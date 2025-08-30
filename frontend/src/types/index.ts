/**
 * Main types export file for VHDL AI IDE
 * Provides centralized access to all TypeScript interfaces and types
 */

// AI-related types
export * from './ai';

// Editor-related types
export * from './editor';

// Component prop interfaces
export * from './components';

// Error handling types
export * from './error';

// Output and response types
export * from './output';

// State management types
export * from './state';

// API-related types
export * from './api';

// Validation utilities
export * from './validation';

// Common utility types
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Event handler types
export type EventHandler<T = void> = () => T;
export type EventHandlerWithPayload<P, T = void> = (payload: P) => T;

// Async operation types
export type AsyncOperation<T> = () => Promise<T>;
export type AsyncOperationWithPayload<P, T> = (payload: P) => Promise<T>;

// Generic callback types
export type Callback<T = void> = (value: T) => void;
export type AsyncCallback<T = void> = (value: T) => Promise<void>;

// Validation types
export type ValidationRule<T> = (value: T) => boolean | string;
export type ValidationRules<T> = {
  [K in keyof T]?: ValidationRule<T[K]>[];
};

// Theme types
export type ThemeMode = 'light' | 'dark' | 'auto';
export type ColorScheme = 'blue' | 'green' | 'purple' | 'orange' | 'red';

// Responsive breakpoints
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

// Loading states
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

// Sort order
export type SortOrder = 'asc' | 'desc';

// Generic ID type
export type ID = string | number;