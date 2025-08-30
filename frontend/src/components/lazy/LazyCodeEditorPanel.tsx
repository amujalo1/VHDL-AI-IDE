/**
 * Lazy Code Editor Panel Component
 * Lazy-loaded wrapper for the Code Editor Panel to improve initial bundle size
 */

import React from 'react';
import LazyComponentWrapper from '../common/LazyComponentWrapper';
import { LoadingSpinner } from '../common/LoadingSpinner';

// Lazy load the Code Editor Panel component
const CodeEditorPanel = React.lazy(() => import('../editor/CodeEditorPanel'));

interface LazyCodeEditorPanelProps {
  designCode: string;
  testbenchCode: string;
  onCodeChange: (type: any, code: string) => void;
  onSelectionChange?: (selection: any, tab: any) => void;
  activeTab?: any;
  onTabChange?: (tab: any) => void;
  theme?: 'light' | 'dark';
  readOnly?: boolean;
  height?: string;
  onExplainCode?: (selection: any, tab: any) => void;
  onModifyCode?: (instructions: string, selection: any, tab: any) => void;
  isAILoading?: boolean;
}

const LazyCodeEditorPanel: React.FC<LazyCodeEditorPanelProps> = (props) => {
  const editorFallback = (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* Tab Header Skeleton */}
      <div className="flex border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <div className="px-4 py-2 text-sm font-medium border-b-2 border-blue-500 text-blue-600 bg-white">
          Design
        </div>
        <div className="px-4 py-2 text-sm font-medium border-b-2 border-transparent text-gray-500">
          Testbench
        </div>
      </div>
      
      {/* Loading Content */}
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Loading Code Editor...</p>
          <p className="mt-2 text-sm text-gray-500">Preparing VHDL editing environment</p>
        </div>
      </div>
      
      {/* Status Bar Skeleton */}
      <div className="flex items-center justify-between px-4 py-2 text-xs text-gray-500 bg-gray-50 border-t border-gray-200 rounded-b-lg">
        <div className="flex items-center space-x-4">
          <span>VHDL</span>
          <span>UTF-8</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>Loading...</span>
        </div>
      </div>
    </div>
  );

  return (
    <LazyComponentWrapper fallback={editorFallback}>
      <CodeEditorPanel {...props} />
    </LazyComponentWrapper>
  );
};

export default LazyCodeEditorPanel;