/**
 * Lazy Monaco Editor Component
 * Lazy-loaded wrapper for the Monaco Editor to improve initial bundle size
 */

import React from 'react';
import LazyComponentWrapper from '../common/LazyComponentWrapper';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { usePerformanceMonitoring } from '../../utils/performance';

// Lazy load the Monaco Editor component
const MonacoEditor = React.lazy(() => import('../editor/MonacoEditor'));

interface LazyMonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSelectionChange?: (selection: any) => void;
  theme?: 'light' | 'dark';
  readOnly?: boolean;
  height?: string;
  language?: string;
  options?: any;
  cursorPosition?: any;
  onCursorPositionChange?: (position: any) => void;
}

const LazyMonacoEditor: React.FC<LazyMonacoEditorProps> = (props) => {
  // Monitor performance for this lazy component
  usePerformanceMonitoring('MonacoEditor');

  const editorFallback = (
    <div className="flex items-center justify-center h-full min-h-[400px] bg-gray-50 border border-gray-200 rounded">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-gray-600">Loading Monaco Editor...</p>
        <p className="mt-2 text-sm text-gray-500">This may take a moment on first load</p>
      </div>
    </div>
  );

  return (
    <LazyComponentWrapper fallback={editorFallback}>
      <MonacoEditor {...props} />
    </LazyComponentWrapper>
  );
};

export default LazyMonacoEditor;