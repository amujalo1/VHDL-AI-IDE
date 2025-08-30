/**
 * API-related types for HTTP requests and responses
 */

import { GenerateCodeRequest, GenerateCodeResponse, ExplainCodeRequest, ExplainCodeResponse, ModifyCodeRequest, ModifyCodeResponse, AIModel } from './ai';
import { BaseError } from './error';

// Base API Configuration
export interface ApiConfig {
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
  retryDelay: number;
  headers?: Record<string, string>;
}

// HTTP Methods
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

// Base API Request
export interface ApiRequest {
  method: HttpMethod;
  url: string;
  data?: any;
  params?: Record<string, any>;
  headers?: Record<string, string>;
  timeout?: number;
}

// Base API Response
export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
}

// API Error Response
export interface ApiErrorResponse {
  success: false;
  error: BaseError;
  status: number;
  statusText: string;
}

// API Endpoints
export interface ApiEndpoints {
  // Code Generation
  generateCode: {
    method: 'POST';
    url: '/api/generate';
    request: GenerateCodeRequest;
    response: GenerateCodeResponse;
  };
  
  // Code Explanation
  explainCode: {
    method: 'POST';
    url: '/api/explain';
    request: ExplainCodeRequest;
    response: ExplainCodeResponse;
  };
  
  // Code Modification
  modifyCode: {
    method: 'POST';
    url: '/api/modify';
    request: ModifyCodeRequest;
    response: ModifyCodeResponse;
  };
  
  // AI Models
  getModels: {
    method: 'GET';
    url: '/api/models';
    response: { success: true; data: AIModel[] };
  };
  
  // Health Check
  healthCheck: {
    method: 'GET';
    url: '/api/health';
    response: { success: true; data: HealthStatus };
  };
}

// Health Status
export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  services: ServiceHealth[];
  uptime: number;
}

export interface ServiceHealth {
  name: string;
  status: 'healthy' | 'unhealthy';
  responseTime?: number;
  lastChecked: Date;
  error?: string;
}

// Request/Response Interceptors
export interface RequestInterceptor {
  onRequest?: (config: ApiRequest) => ApiRequest | Promise<ApiRequest>;
  onRequestError?: (error: any) => any;
}

export interface ResponseInterceptor {
  onResponse?: (response: ApiResponse) => ApiResponse | Promise<ApiResponse>;
  onResponseError?: (error: any) => any;
}

// API Client Configuration
export interface ApiClientConfig extends ApiConfig {
  requestInterceptors?: RequestInterceptor[];
  responseInterceptors?: ResponseInterceptor[];
  enableRetry?: boolean;
  enableCache?: boolean;
  cacheTimeout?: number;
}

// Cache Configuration
export interface CacheConfig {
  enabled: boolean;
  timeout: number;
  maxSize: number;
  strategy: 'memory' | 'localStorage' | 'sessionStorage';
}

// Request Queue Item
export interface QueuedRequest {
  id: string;
  request: ApiRequest;
  timestamp: Date;
  retryCount: number;
  priority: 'low' | 'normal' | 'high';
}

// API Client Interface
export interface ApiClient {
  get<T>(url: string, config?: Partial<ApiRequest>): Promise<T>;
  post<T>(url: string, data?: any, config?: Partial<ApiRequest>): Promise<T>;
  put<T>(url: string, data?: any, config?: Partial<ApiRequest>): Promise<T>;
  delete<T>(url: string, config?: Partial<ApiRequest>): Promise<T>;
  patch<T>(url: string, data?: any, config?: Partial<ApiRequest>): Promise<T>;
  request<T>(config: ApiRequest): Promise<T>;
}