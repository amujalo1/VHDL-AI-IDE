/**
 * API service functions for backend communication
 */

import axios, { AxiosResponse, AxiosError, AxiosRequestConfig } from 'axios';
import { 
  GenerateCodeRequest, 
  GenerateCodeResponse,
  ExplainCodeRequest,
  ExplainCodeResponse,
  ModifyCodeRequest,
  ModifyCodeResponse,
  AIModel
} from '../types/ai';
import { 
  ApiResponse,
  HealthStatus,
  ServiceHealth
} from '../types/api';
import { 
  BaseError, 
  NetworkError, 
  AIServiceError, 
  ValidationError,
  RateLimitError,
  ServerError
} from '../types/error';
import { 
  validateGenerateCodeRequest as validateGenRequest,
  validateExplainCodeRequest as validateExpRequest,
  validateModifyCodeRequest as validateModRequest,
  sanitizeAndValidateRequest,
  formatValidationErrors
} from '../utils/validation';

// API Configuration
const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  timeout: 30000, // 30 seconds timeout
  retryAttempts: 3,
  retryDelay: 1000, // 1 second base delay
  retryBackoff: 2, // Exponential backoff multiplier
};

// Response types for API endpoints
export interface ModelsResponse {
  success: true;
  data: AIModel[];
}

export interface HealthResponse {
  success: true;
  data: HealthStatus;
}

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Utility functions for error handling and retry logic
const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

const isRetryableError = (error: AxiosError): boolean => {
  if (!error.response) return true; // Network errors are retryable
  
  const status = error.response.status;
  // Retry on server errors (5xx) and rate limiting (429)
  return status >= 500 || status === 429;
};

const createAppError = (error: AxiosError): BaseError => {
  const timestamp = new Date();
  
  if (!error.response) {
    // Network error
    const networkError: NetworkError = {
      code: 'NETWORK_ERROR',
      message: 'Network connection failed. Please check your internet connection.',
      details: { originalMessage: error.message },
      timestamp,
      status: 0,
      statusText: 'Network Error',
      url: error.config?.url,
    };
    return networkError;
  }

  const { status, statusText, data } = error.response;
  const url = error.config?.url;

  switch (status) {
    case 400:
      const validationError: ValidationError = {
        code: 'VALIDATION_ERROR',
        message: data?.error?.message || 'Invalid request data',
        details: data?.error?.details,
        timestamp,
        field: data?.error?.field,
        validationRules: data?.error?.validationRules,
      };
      return validationError;

    case 429:
      const rateLimitError: RateLimitError = {
        code: 'RATE_LIMIT_ERROR',
        message: 'Too many requests. Please try again later.',
        details: data?.error?.details,
        timestamp,
        retryAfter: parseInt(error.response.headers['retry-after']) || 60,
        limit: parseInt(error.response.headers['x-ratelimit-limit']) || undefined,
        remaining: parseInt(error.response.headers['x-ratelimit-remaining']) || undefined,
      };
      return rateLimitError;

    case 502:
    case 503:
    case 504:
      const aiServiceError: AIServiceError = {
        code: 'AI_SERVICE_ERROR',
        message: 'AI service is temporarily unavailable. Please try again.',
        details: data?.error?.details,
        timestamp,
        provider: data?.error?.provider,
        model: data?.error?.model,
        retryable: true,
      };
      return aiServiceError;

    default:
      const serverError: ServerError = {
        code: 'SERVER_ERROR',
        message: data?.error?.message || `Server error: ${statusText}`,
        details: data?.error?.details,
        timestamp,
        status,
        requestId: error.response.headers['x-request-id'],
      };
      return serverError;
  }
};

// Request interceptor for adding auth tokens, logging, etc.
api.interceptors.request.use(
  (config) => {
    // Add timestamp to requests for debugging
    config.metadata = { startTime: new Date() };
    
    // Add session ID if available
    const sessionId = localStorage.getItem('sessionId');
    if (sessionId) {
      config.headers = config.headers || {};
      config.headers['X-Session-ID'] = sessionId;
    }
    
    // Add request ID for tracking
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    config.headers = config.headers || {};
    config.headers['X-Request-ID'] = requestId;
    
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`, {
      requestId,
      data: config.data,
      params: config.params,
    });
    
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for logging and error handling
api.interceptors.response.use(
  (response: AxiosResponse) => {
    const duration = response.config.metadata?.startTime 
      ? new Date().getTime() - response.config.metadata.startTime.getTime()
      : 0;
    
    const requestId = response.config.headers?.['X-Request-ID'];
    
    console.log(`API Response: ${response.status} ${response.config.url} (${duration}ms)`, {
      requestId,
      status: response.status,
      data: response.data,
    });
    
    // Validate response structure
    if (response.data && typeof response.data === 'object') {
      if (!('success' in response.data)) {
        console.warn('API response missing success field:', response.data);
      }
    }
    
    return response;
  },
  (error: AxiosError) => {
    const duration = error.config?.metadata?.startTime 
      ? new Date().getTime() - error.config.metadata.startTime.getTime()
      : 0;
      
    const requestId = error.config?.headers?.['X-Request-ID'];
    
    console.error(`API Error: ${error.response?.status || 'Network'} ${error.config?.url} (${duration}ms)`, {
      requestId,
      error: error.response?.data || error.message,
      status: error.response?.status,
    });
    
    // Transform axios error to app error
    const appError = createAppError(error);
    return Promise.reject(appError);
  }
);

// Retry wrapper function
const withRetry = async <T>(
  operation: () => Promise<T>,
  maxAttempts: number = API_CONFIG.retryAttempts,
  baseDelay: number = API_CONFIG.retryDelay
): Promise<T> => {
  let lastError: BaseError;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as BaseError;
      
      // Don't retry on validation errors or non-retryable errors
      if (lastError.code === 'VALIDATION_ERROR' || 
          (lastError.code === 'AI_SERVICE_ERROR' && !(lastError as AIServiceError).retryable)) {
        throw lastError;
      }
      
      // Don't retry on the last attempt
      if (attempt === maxAttempts) {
        throw lastError;
      }
      
      // Calculate delay with exponential backoff
      const delay = baseDelay * Math.pow(API_CONFIG.retryBackoff, attempt - 1);
      console.log(`API retry attempt ${attempt}/${maxAttempts} after ${delay}ms delay`);
      
      await sleep(delay);
    }
  }
  
  throw lastError!;
};

// Import validation utilities
import { 
  validateGenerateCodeRequest as validateGenRequest,
  validateExplainCodeRequest as validateExpRequest,
  validateModifyCodeRequest as validateModRequest,
  sanitizeAndValidateRequest,
  formatValidationErrors
} from '../utils/validation';

// Response validation functions
const validateGenerateCodeResponse = (response: any): GenerateCodeResponse => {
  if (!response || typeof response !== 'object') {
    throw new Error('Invalid response format');
  }
  if (!response.success) {
    throw new Error(response.error?.message || 'Code generation failed');
  }
  if (!response.data || !response.data.design || !response.data.testbench) {
    throw new Error('Response missing required code data');
  }
  return response as GenerateCodeResponse;
};

const validateExplainCodeResponse = (response: any): ExplainCodeResponse => {
  if (!response || typeof response !== 'object') {
    throw new Error('Invalid response format');
  }
  if (!response.success) {
    throw new Error(response.error?.message || 'Code explanation failed');
  }
  if (!response.data || !response.data.explanation) {
    throw new Error('Response missing explanation data');
  }
  return response as ExplainCodeResponse;
};

const validateModifyCodeResponse = (response: any): ModifyCodeResponse => {
  if (!response || typeof response !== 'object') {
    throw new Error('Invalid response format');
  }
  if (!response.success) {
    throw new Error(response.error?.message || 'Code modification failed');
  }
  if (!response.data || !response.data.modifiedCode) {
    throw new Error('Response missing modified code data');
  }
  return response as ModifyCodeResponse;
};

// API Service Functions

/**
 * Generate VHDL code from natural language prompt
 */
export const generateCode = async (request: GenerateCodeRequest): Promise<GenerateCodeResponse> => {
  // Sanitize and validate input
  const { sanitized, validation } = sanitizeAndValidateRequest(request, validateGenRequest);
  
  if (!validation.isValid) {
    const errorMessage = formatValidationErrors(validation.errors);
    throw new Error(errorMessage);
  }
  
  return withRetry(async () => {
    const response = await api.post('/generate', sanitized);
    return validateGenerateCodeResponse(response.data);
  });
};

/**
 * Explain VHDL code section
 */
export const explainCode = async (request: ExplainCodeRequest): Promise<ExplainCodeResponse> => {
  // Sanitize and validate input
  const { sanitized, validation } = sanitizeAndValidateRequest(request, validateExpRequest);
  
  if (!validation.isValid) {
    const errorMessage = formatValidationErrors(validation.errors);
    throw new Error(errorMessage);
  }
  
  return withRetry(async () => {
    const response = await api.post('/explain', sanitized);
    return validateExplainCodeResponse(response.data);
  });
};

/**
 * Modify VHDL code section
 */
export const modifyCode = async (request: ModifyCodeRequest): Promise<ModifyCodeResponse> => {
  // Sanitize and validate input
  const { sanitized, validation } = sanitizeAndValidateRequest(request, validateModRequest);
  
  if (!validation.isValid) {
    const errorMessage = formatValidationErrors(validation.errors);
    throw new Error(errorMessage);
  }
  
  return withRetry(async () => {
    const response = await api.post('/modify', sanitized);
    return validateModifyCodeResponse(response.data);
  });
};

/**
 * Get available AI models
 */
export const getModels = async (): Promise<ModelsResponse> => {
  return withRetry(async () => {
    const response = await api.get('/models');
    
    if (!response.data || !response.data.success || !Array.isArray(response.data.data)) {
      throw new Error('Invalid models response format');
    }
    
    return response.data as ModelsResponse;
  }, 2); // Fewer retries for model list
};

/**
 * Get health status
 */
export const getHealth = async (): Promise<HealthResponse> => {
  return withRetry(async () => {
    const response = await api.get('/health');
    
    if (!response.data || !response.data.success || !response.data.data) {
      throw new Error('Invalid health response format');
    }
    
    return response.data as HealthResponse;
  }, 1); // No retries for health check
};

/**
 * Get provider health status
 */
export const getProviderHealth = async (provider: string): Promise<HealthResponse> => {
  if (!provider || provider.trim().length === 0) {
    throw new Error('Provider name is required');
  }
  
  return withRetry(async () => {
    const response = await api.get(`/health/provider/${encodeURIComponent(provider)}`);
    
    if (!response.data || !response.data.success || !response.data.data) {
      throw new Error('Invalid provider health response format');
    }
    
    return response.data as HealthResponse;
  }, 1); // No retries for health check
};

/**
 * Ping server for connectivity check
 */
export const ping = async (): Promise<{ success: boolean; timestamp: Date }> => {
  try {
    const response = await api.get('/ping', { timeout: 5000 }); // Shorter timeout for ping
    return {
      success: response.status === 200,
      timestamp: new Date(),
    };
  } catch (error) {
    return {
      success: false,
      timestamp: new Date(),
    };
  }
};

// Utility functions for external use
export const apiUtils = {
  /**
   * Check if an error is retryable
   */
  isRetryableError: (error: BaseError): boolean => {
    return error.code === 'NETWORK_ERROR' || 
           error.code === 'AI_SERVICE_ERROR' || 
           error.code === 'RATE_LIMIT_ERROR' ||
           (error.code === 'SERVER_ERROR' && (error as ServerError).status >= 500);
  },

  /**
   * Get retry delay for an error
   */
  getRetryDelay: (attempt: number, baseDelay: number = API_CONFIG.retryDelay): number => {
    return baseDelay * Math.pow(API_CONFIG.retryBackoff, attempt - 1);
  },

  /**
   * Create a custom retry wrapper
   */
  withRetry,

  /**
   * Get API configuration
   */
  getConfig: () => ({ ...API_CONFIG }),
};

// Export the axios instance for custom requests
export { api };

// Export configuration for external use
export { API_CONFIG };

// Type for axios config with metadata
declare module 'axios' {
  interface AxiosRequestConfig {
    metadata?: {
      startTime: Date;
    };
  }
}