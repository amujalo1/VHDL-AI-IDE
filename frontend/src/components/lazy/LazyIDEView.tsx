/**
 * Lazy IDE View Component
 * Lazy-loaded wrapper for the main IDE View to improve initial bundle size
 */

import React from 'react';
import LazyComponentWrapper from '../common/LazyComponentWrapper';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { usePerformanceMonitoring } from '../../utils/performance';

// Lazy load the IDE View component
const IDEView = React.lazy(() => import('../views/IDEView'));

const LazyIDEView: React.FC = () => {
  // Monitor performance for this lazy component
  usePerformanceMonitoring('IDEView');

  const ideViewFallback = (
    <div className="h-full flex flex-col lg:flex-row">
      {/* Left Panel Skeleton */}
      <div className="w-full lg:w-1/3 border-r border-gray-200 bg-white">
        <div className="p-4">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
            <div className="h-10 bg-gray-200 rounded mb-4"></div>
            <div className="h-10 bg-blue-200 rounded"></div>
          </div>
        </div>
      </div>

      {/* Right Panel Container Skeleton */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Center Panel Skeleton */}
        <div className="flex-1 lg:w-2/3 border-r border-gray-200 bg-white">
          <div className="h-full flex flex-col">
            <div className="flex border-b border-gray-200 bg-gray-50">
              <div className="px-4 py-2 bg-white border-b-2 border-blue-500">Design</div>
              <div className="px-4 py-2">Testbench</div>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <LoadingSpinner size="large" />
                <p className="mt-4 text-gray-600">Loading VHDL AI IDE...</p>
                <p className="mt-2 text-sm text-gray-500">Initializing editor and AI services</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel Skeleton */}
        <div className="w-full lg:w-1/3 bg-white">
          <div className="p-4">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                <div className="h-3 bg-gray-200 rounded w-4/6"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <LazyComponentWrapper fallback={ideViewFallback}>
      <IDEView />
    </LazyComponentWrapper>
  );
};

export default LazyIDEView;