/**
 * Error handling types and response formats
 */

// Base Error Types
export interface BaseError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

// API Error Response
export interface ErrorResponse {
  success: false;
  error: BaseError;
}

// Specific Error Types
export interface ValidationError extends BaseError {
  code: 'VALIDATION_ERROR';
  field?: string;
  validationRules?: string[];
}

export interface NetworkError extends BaseError {
  code: 'NETWORK_ERROR';
  status?: number;
  statusText?: string;
  url?: string;
}

export interface AIServiceError extends BaseError {
  code: 'AI_SERVICE_ERROR';
  provider?: string;
  model?: string;
  retryable?: boolean;
}

export interface AuthenticationError extends BaseError {
  code: 'AUTHENTICATION_ERROR';
  redirectUrl?: string;
}

export interface RateLimitError extends BaseError {
  code: 'RATE_LIMIT_ERROR';
  retryAfter?: number;
  limit?: number;
  remaining?: number;
}

export interface ServerError extends BaseError {
  code: 'SERVER_ERROR';
  status: number;
  requestId?: string;
}

// Error Union Type
export type AppError = 
  | ValidationError 
  | NetworkError 
  | AIServiceError 
  | AuthenticationError 
  | RateLimitError 
  | ServerError;

// UI Error interface for display purposes
export interface UIError {
  id: string;
  code: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
  timestamp: Date;
  context?: any;
  actions?: Array<{
    label: string;
    handler: () => void;
    style: 'primary' | 'secondary';
  }>;
}

// Error Severity Levels
export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';

// Error Context
export interface ErrorContext {
  component?: string;
  action?: string;
  userId?: string;
  sessionId?: string;
  userAgent?: string;
  url?: string;
  timestamp: Date;
}

// Error Handler Function Type
export type ErrorHandler = (error: AppError, context?: ErrorContext) => void;

// Error Recovery Options
export interface ErrorRecoveryOptions {
  retry?: {
    enabled: boolean;
    maxAttempts: number;
    delay: number;
    backoff?: 'linear' | 'exponential';
  };
  fallback?: {
    enabled: boolean;
    action: () => void;
    message?: string;
  };
  redirect?: {
    enabled: boolean;
    url: string;
    delay?: number;
  };
}

// Error Boundary State
export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: any;
  errorId?: string;
}

// Form Validation Error
export interface FormValidationError {
  field: string;
  message: string;
  code: string;
}

// API Response Wrapper
export type ApiResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: BaseError };

// Error Toast Configuration
export interface ErrorToastConfig {
  show: boolean;
  duration: number;
  position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  dismissible: boolean;
}

// Error Logging Configuration
export interface ErrorLoggingConfig {
  enabled: boolean;
  level: 'error' | 'warn' | 'info' | 'debug';
  includeStackTrace: boolean;
  includeUserContext: boolean;
  endpoint?: string;
}