/**
 * Lazy Component Wrapper
 * Provides error boundaries and loading states for lazy-loaded components
 */

import React from 'react';
import { ErrorBoundary } from '../error/ErrorBoundary';
import LoadingSuspense from './LoadingSuspense';

interface LazyComponentWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  errorFallback?: React.ComponentType<{ error: Error; resetError: () => void }>;
  className?: string;
}

const LazyComponentWrapper: React.FC<LazyComponentWrapperProps> = ({
  children,
  fallback,
  errorFallback,
  className = ''
}) => {
  return (
    <ErrorBoundary fallback={errorFallback}>
      <LoadingSuspense fallback={fallback} className={className}>
        {children}
      </LoadingSuspense>
    </ErrorBoundary>
  );
};

export default LazyComponentWrapper;