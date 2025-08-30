/**
 * Performance Dashboard Component
 * Development-only component for monitoring performance metrics
 */

import React, { useState, useEffect } from 'react';
import { performanceObserver, measureBundleImpact } from '../../utils/performance';

interface PerformanceDashboardProps {
  isVisible?: boolean;
  onToggle?: () => void;
}

const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  isVisible = false,
  onToggle
}) => {
  const [metrics, setMetrics] = useState<Record<string, number>>({});
  const [bundleInfo, setBundleInfo] = useState<any>(null);

  useEffect(() => {
    if (isVisible) {
      // Update metrics every 2 seconds when visible
      const interval = setInterval(() => {
        setMetrics(performanceObserver.getMetrics());
        setBundleInfo(measureBundleImpact());
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [isVisible]);

  // Only render in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  if (!isVisible) {
    return (
      <button
        onClick={onToggle}
        className="fixed bottom-4 left-4 bg-blue-600 text-white px-3 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors z-50"
        title="Show Performance Dashboard"
      >
        📊 Perf
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 bg-white border border-gray-300 rounded-lg shadow-lg p-4 max-w-md z-50">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-800">Performance Metrics</h3>
        <button
          onClick={onToggle}
          className="text-gray-500 hover:text-gray-700"
          title="Hide Performance Dashboard"
        >
          ✕
        </button>
      </div>

      {/* Lazy Loading Metrics */}
      <div className="mb-4">
        <h4 className="text-xs font-medium text-gray-600 mb-2">Lazy Loading Times</h4>
        <div className="space-y-1">
          {Object.entries(metrics)
            .filter(([key]) => key.startsWith('lazy-'))
            .map(([key, value]) => (
              <div key={key} className="flex justify-between text-xs">
                <span className="text-gray-600">{key.replace('lazy-', '')}:</span>
                <span className={`font-mono ${value > 1000 ? 'text-red-600' : value > 500 ? 'text-yellow-600' : 'text-green-600'}`}>
                  {value.toFixed(1)}ms
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Bundle Information */}
      {bundleInfo && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-gray-600 mb-2">Bundle Info</h4>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-600">Total Size:</span>
              <span className="font-mono text-blue-600">
                {(bundleInfo.totalBundleSize / 1024).toFixed(1)}KB
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-600">Chunks:</span>
              <span className="font-mono text-blue-600">{bundleInfo.chunkCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* Top Chunks */}
      {bundleInfo?.chunks && (
        <div>
          <h4 className="text-xs font-medium text-gray-600 mb-2">Largest Chunks</h4>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {bundleInfo.chunks
              .sort((a: any, b: any) => b.size - a.size)
              .slice(0, 5)
              .map((chunk: any, index: number) => (
                <div key={index} className="flex justify-between text-xs">
                  <span className="text-gray-600 truncate mr-2" title={chunk.name}>
                    {chunk.name.length > 15 ? `${chunk.name.slice(0, 15)}...` : chunk.name}
                  </span>
                  <span className="font-mono text-purple-600">
                    {(chunk.size / 1024).toFixed(1)}KB
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Performance Tips */}
      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="text-xs text-gray-500">
          💡 Lazy loading active for Monaco Editor and heavy components
        </div>
      </div>
    </div>
  );
};

export default PerformanceDashboard;