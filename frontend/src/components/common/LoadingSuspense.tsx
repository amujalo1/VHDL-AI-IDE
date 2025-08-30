/**
 * Loading Suspense Component
 * Provides loading boundaries for lazy-loaded components
 */

import React from 'react';
import { LoadingSpinner } from './LoadingSpinner';

interface LoadingSuspenseProps {
  fallback?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const LoadingSuspense: React.FC<LoadingSuspenseProps> = ({
  fallback,
  children,
  className = ''
}) => {
  const defaultFallback = (
    <div className={`flex items-center justify-center min-h-[400px] ${className}`}>
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-gray-600">Loading component...</p>
      </div>
    </div>
  );

  return (
    <React.Suspense fallback={fallback || defaultFallback}>
      {children}
    </React.Suspense>
  );
};

export default LoadingSuspense;