/**
 * Performance Monitoring Utilities
 * Tools for monitoring and optimizing application performance
 */

// Performance metrics interface
export interface PerformanceMetrics {
  loadTime: number;
  renderTime: number;
  bundleSize?: number;
  chunkLoadTimes: Record<string, number>;
}

// Performance observer for monitoring lazy loading
export class LazyLoadPerformanceObserver {
  private metrics: Map<string, number> = new Map();
  private observer?: PerformanceObserver;

  constructor() {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      this.initializeObserver();
    }
  }

  private initializeObserver() {
    this.observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'navigation') {
          this.metrics.set('pageLoad', entry.duration);
        } else if (entry.entryType === 'resource') {
          const resourceEntry = entry as PerformanceResourceTiming;
          if (resourceEntry.name.includes('chunk') || resourceEntry.name.includes('lazy')) {
            this.metrics.set(`chunk_${resourceEntry.name}`, resourceEntry.duration);
          }
        }
      }
    });

    this.observer.observe({ entryTypes: ['navigation', 'resource'] });
  }

  // Mark the start of a lazy component load
  markLazyLoadStart(componentName: string) {
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.mark(`lazy-${componentName}-start`);
    }
  }

  // Mark the end of a lazy component load
  markLazyLoadEnd(componentName: string) {
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.mark(`lazy-${componentName}-end`);
      window.performance.measure(
        `lazy-${componentName}`,
        `lazy-${componentName}-start`,
        `lazy-${componentName}-end`
      );
      
      const measure = window.performance.getEntriesByName(`lazy-${componentName}`)[0];
      if (measure) {
        this.metrics.set(`lazy-${componentName}`, measure.duration);
      }
    }
  }

  // Get all collected metrics
  getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }

  // Log performance metrics to console (development only)
  logMetrics() {
    if (process.env.NODE_ENV === 'development') {
      console.group('🚀 Performance Metrics');
      for (const [key, value] of this.metrics) {
        console.log(`${key}: ${value.toFixed(2)}ms`);
      }
      console.groupEnd();
    }
  }

  // Clean up observer
  disconnect() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

// Global performance observer instance
export const performanceObserver = new LazyLoadPerformanceObserver();

// Hook for monitoring component performance
export const usePerformanceMonitoring = (componentName: string) => {
  React.useEffect(() => {
    performanceObserver.markLazyLoadStart(componentName);
    
    return () => {
      performanceObserver.markLazyLoadEnd(componentName);
    };
  }, [componentName]);
};

// Utility to measure bundle size impact
export const measureBundleImpact = () => {
  if (typeof window !== 'undefined' && window.performance) {
    const resources = window.performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const jsResources = resources.filter(resource => 
      resource.name.endsWith('.js') && !resource.name.includes('node_modules')
    );
    
    const totalSize = jsResources.reduce((total, resource) => {
      return total + (resource.transferSize || 0);
    }, 0);
    
    return {
      totalBundleSize: totalSize,
      chunkCount: jsResources.length,
      chunks: jsResources.map(resource => ({
        name: resource.name.split('/').pop() || 'unknown',
        size: resource.transferSize || 0,
        loadTime: resource.duration
      }))
    };
  }
  
  return null;
};

// React import for the hook
import React from 'react';