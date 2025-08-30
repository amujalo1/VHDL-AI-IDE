/**
 * React Query client configuration
 */

import { QueryClient } from '@tanstack/react-query';
import { BaseError, UIError } from '../types/error';

// Create query client with custom configuration
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time: 5 minutes for most queries
      staleTime: 5 * 60 * 1000,
      // Cache time: 10 minutes
      gcTime: 10 * 60 * 1000,
      // Retry configuration
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus for critical data
      refetchOnWindowFocus: false,
      // Refetch on reconnect
      refetchOnReconnect: true,
    },
    mutations: {
      // Retry mutations once
      retry: 1,
      // Retry delay for mutations
      retryDelay: 1000,
    },
  },
});

// Global error handler for React Query
export const handleQueryError = (error: any): UIError => {
  console.error('Query error:', error);
  
  // If error is already a BaseError from our API services, convert to UIError
  if (error && typeof error === 'object' && 'code' in error && 'message' in error) {
    const baseError = error as BaseError;
    
    return {
      id: crypto.randomUUID(),
      code: baseError.code,
      title: getErrorTitle(baseError.code),
      message: baseError.message,
      severity: getErrorSeverity(baseError.code),
      timestamp: baseError.timestamp || new Date(),
      context: {
        details: baseError.details,
        originalError: baseError,
      },
      actions: getErrorActions(baseError.code),
    };
  }
  
  // Legacy error handling for axios errors (fallback)
  if (error?.response) {
    const status = error.response.status;
    const data = error.response.data;
    
    return {
      id: crypto.randomUUID(),
      code: `HTTP_${status}`,
      title: getHttpErrorTitle(status),
      message: data?.error?.message || data?.message || getHttpErrorMessage(status),
      severity: getHttpErrorSeverity(status),
      timestamp: new Date(),
      context: {
        status,
        details: data,
      },
      actions: getHttpErrorActions(status),
    };
  }
  
  // Network or unknown error
  return {
    id: crypto.randomUUID(),
    code: 'NETWORK_ERROR',
    title: 'Network Error',
    message: error?.message || 'Unable to connect to the server. Please check your internet connection.',
    severity: 'error',
    timestamp: new Date(),
    context: {
      originalError: error?.message,
    },
  };
};

// Helper functions for error handling
const getErrorTitle = (code: string): string => {
  switch (code) {
    case 'VALIDATION_ERROR':
      return 'Invalid Input';
    case 'NETWORK_ERROR':
      return 'Network Error';
    case 'AI_SERVICE_ERROR':
      return 'AI Service Error';
    case 'RATE_LIMIT_ERROR':
      return 'Rate Limit Exceeded';
    case 'SERVER_ERROR':
      return 'Server Error';
    case 'AUTHENTICATION_ERROR':
      return 'Authentication Required';
    default:
      return 'Error';
  }
};

const getErrorSeverity = (code: string): 'info' | 'warning' | 'error' => {
  switch (code) {
    case 'VALIDATION_ERROR':
      return 'warning';
    case 'RATE_LIMIT_ERROR':
      return 'warning';
    case 'AUTHENTICATION_ERROR':
      return 'warning';
    case 'NETWORK_ERROR':
    case 'AI_SERVICE_ERROR':
    case 'SERVER_ERROR':
      return 'error';
    default:
      return 'error';
  }
};

const getErrorActions = (code: string): Array<{ label: string; handler: () => void; style: 'primary' | 'secondary' }> => {
  switch (code) {
    case 'NETWORK_ERROR':
      return [
        {
          label: 'Retry',
          handler: () => window.location.reload(),
          style: 'primary',
        },
      ];
    case 'RATE_LIMIT_ERROR':
      return [
        {
          label: 'Wait and Retry',
          handler: () => setTimeout(() => window.location.reload(), 5000),
          style: 'primary',
        },
      ];
    default:
      return [];
  }
};

const getHttpErrorTitle = (status: number): string => {
  switch (status) {
    case 400:
      return 'Invalid Request';
    case 401:
      return 'Authentication Required';
    case 403:
      return 'Access Denied';
    case 404:
      return 'Not Found';
    case 429:
      return 'Rate Limit Exceeded';
    case 500:
      return 'Server Error';
    case 503:
      return 'Service Unavailable';
    default:
      return 'HTTP Error';
  }
};

const getHttpErrorMessage = (status: number): string => {
  switch (status) {
    case 400:
      return 'The request was invalid. Please check your input.';
    case 401:
      return 'Please authenticate to continue.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 429:
      return 'Too many requests. Please wait a moment before trying again.';
    case 500:
      return 'An internal server error occurred. Please try again later.';
    case 503:
      return 'The service is temporarily unavailable. Please try again later.';
    default:
      return 'An unexpected error occurred.';
  }
};

const getHttpErrorSeverity = (status: number): 'info' | 'warning' | 'error' => {
  if (status >= 400 && status < 500) {
    return status === 429 ? 'warning' : 'warning';
  }
  return 'error';
};

const getHttpErrorActions = (status: number): Array<{ label: string; handler: () => void; style: 'primary' | 'secondary' }> => {
  switch (status) {
    case 429:
      return [
        {
          label: 'Retry',
          handler: () => window.location.reload(),
          style: 'primary',
        },
      ];
    default:
      return [];
  }
};

// Query keys for consistent caching
export const queryKeys = {
  // AI Models
  models: ['models'] as const,
  model: (id: string) => ['models', id] as const,
  
  // AI Operations
  operations: ['operations'] as const,
  operation: (id: string) => ['operations', id] as const,
  
  // Health checks
  health: ['health'] as const,
  providerHealth: (provider: string) => ['health', 'provider', provider] as const,
  
  // Session
  session: ['session'] as const,
  sessionData: (sessionId: string) => ['session', sessionId] as const,
} as const;