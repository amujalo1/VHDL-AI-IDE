/**
 * Code Editor Panel Component
 * Implements dual-tab editor system for design.vhd and testbench.vhd
 * with content and cursor position preservation, selection tracking, and highlighting
 */

import React, { useState, useCallback, useEffect } from 'react';
import { LazyMonacoEditor } from '../lazy';
import ActionButtons from './ActionButtons';
import ModificationModal from './ModificationModal';
import VHDLValidator, { ValidationStatusIndicator, useVHDLValidation } from './VHDLValidator';
import { ValidationError } from '../../utils/validation';
import { EditorTab, EditorSelection, EditorPosition, EditorTabInfo } from '../../types/editor';
import { useEditorSelection } from '../../hooks/useEditorSelection';

interface CodeEditorPanelProps {
  designCode: string;
  testbenchCode: string;
  onCodeChange: (type: EditorTab, code: string) => void;
  onSelectionChange?: (selection: EditorSelection | null, tab: EditorTab) => void;
  activeTab?: EditorTab;
  onTabChange?: (tab: EditorTab) => void;
  theme?: 'light' | 'dark';
  readOnly?: boolean;
  height?: string;
  // Action button handlers
  onExplainCode?: (selection: EditorSelection, tab: EditorTab) => void;
  onModifyCode?: (instructions: string, selection: EditorSelection, tab: EditorTab) => void;
  isAILoading?: boolean;
}

const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  designCode,
  testbenchCode,
  onCodeChange,
  onSelectionChange,
  activeTab: controlledActiveTab,
  onTabChange,
  theme = 'light',
  readOnly = false,
  height = '500px',
  onExplainCode,
  onModifyCode,
  isAILoading = false
}) => {
  // Internal state for uncontrolled mode
  const [internalActiveTab, setInternalActiveTab] = useState<EditorTab>('design');
  
  // Modal state
  const [isModificationModalOpen, setIsModificationModalOpen] = useState(false);
  
  // Validation state
  const [validationErrors, setValidationErrors] = useState<{
    design: ValidationError[];
    testbench: ValidationError[];
  }>({ design: [], testbench: [] });
  
  // Use VHDL validation hooks
  const designValidation = useVHDLValidation(designCode);
  const testbenchValidation = useVHDLValidation(testbenchCode);
  
  // Tab information with cursor positions
  const [tabInfo, setTabInfo] = useState<Record<EditorTab, EditorTabInfo>>({
    design: {
      id: 'design',
      label: 'Design',
      filename: 'design.vhd',
      content: designCode,
      isDirty: false,
      cursorPosition: { line: 1, column: 1 }
    },
    testbench: {
      id: 'testbench',
      label: 'Testbench',
      filename: 'testbench.vhd',
      content: testbenchCode,
      isDirty: false,
      cursorPosition: { line: 1, column: 1 }
    }
  });

  // Use editor selection hook for enhanced selection management
  const {
    currentSelection,
    hasSelection,
    isValidSelection,
    setSelection,
    getSelectionInfo,
    tabSelections
  } = useEditorSelection({
    onSelectionChange,
    minSelectionLength: 1,
    maxSelectionLength: 5000
  });

  // Determine active tab (controlled vs uncontrolled)
  const activeTab = controlledActiveTab ?? internalActiveTab;

  // Update tab info when props change
  useEffect(() => {
    setTabInfo(prev => ({
      ...prev,
      design: {
        ...prev.design,
        content: designCode,
        isDirty: prev.design.content !== designCode && prev.design.content !== ''
      },
      testbench: {
        ...prev.testbench,
        content: testbenchCode,
        isDirty: prev.testbench.content !== testbenchCode && prev.testbench.content !== ''
      }
    }));
  }, [designCode, testbenchCode]);

  // Handle tab switching
  const handleTabChange = useCallback((tab: EditorTab) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalActiveTab(tab);
    }
  }, [onTabChange]);

  // Handle code changes
  const handleCodeChange = useCallback((value: string) => {
    const currentTab = activeTab;
    
    // Update tab info
    setTabInfo(prev => ({
      ...prev,
      [currentTab]: {
        ...prev[currentTab],
        content: value,
        isDirty: true
      }
    }));

    // Call parent handler
    onCodeChange(currentTab, value);
  }, [activeTab, onCodeChange]);

  // Handle selection changes
  const handleSelectionChange = useCallback((selection: EditorSelection | null) => {
    const currentTab = activeTab;
    
    // Use the enhanced selection hook
    setSelection(selection, currentTab);
  }, [activeTab, setSelection]);

  // Handle cursor position changes
  const handleCursorPositionChange = useCallback((position: EditorPosition) => {
    const currentTab = activeTab;
    
    setTabInfo(prev => ({
      ...prev,
      [currentTab]: {
        ...prev[currentTab],
        cursorPosition: position
      }
    }));
  }, [activeTab]);

  // Action button handlers
  const handleExplainCode = useCallback((selection: EditorSelection, tab: EditorTab) => {
    if (onExplainCode && !isAILoading) {
      onExplainCode(selection, tab);
    }
  }, [onExplainCode, isAILoading]);

  const handleModifyCodeRequest = useCallback((selection: EditorSelection, tab: EditorTab) => {
    if (!isAILoading) {
      setIsModificationModalOpen(true);
    }
  }, [isAILoading]);

  const handleModifyCodeSubmit = useCallback((instructions: string, selection: EditorSelection, tab: EditorTab) => {
    if (onModifyCode && !isAILoading) {
      onModifyCode(instructions, selection, tab);
      setIsModificationModalOpen(false);
    }
  }, [onModifyCode, isAILoading]);

  const handleCloseModificationModal = useCallback(() => {
    if (!isAILoading) {
      setIsModificationModalOpen(false);
    }
  }, [isAILoading]);

  // Get current tab content and cursor position
  const currentTabInfo = tabInfo[activeTab];
  const selectionInfo = getSelectionInfo();

  return (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* Tab Header */}
      <div className="flex border-b border-gray-200 bg-gray-50 rounded-t-lg">
        {Object.values(tabInfo).map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`
              px-4 py-2 text-sm font-medium border-b-2 transition-colors duration-200
              ${activeTab === tab.id
                ? 'border-blue-500 text-blue-600 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
              ${tab.isDirty ? 'italic' : ''}
            `}
          >
            <span className="flex items-center space-x-2">
              <span>{tab.label}</span>
              {tab.isDirty && (
                <span className="w-2 h-2 bg-orange-400 rounded-full" title="Unsaved changes" />
              )}
              {/* Validation indicator */}
              {tab.id === 'design' && designValidation.errors.length > 0 && (
                <span className="w-2 h-2 bg-red-400 rounded-full" title={`${designValidation.errors.length} validation error${designValidation.errors.length > 1 ? 's' : ''}`} />
              )}
              {tab.id === 'design' && designValidation.warnings.length > 0 && designValidation.errors.length === 0 && (
                <span className="w-2 h-2 bg-yellow-400 rounded-full" title={`${designValidation.warnings.length} validation warning${designValidation.warnings.length > 1 ? 's' : ''}`} />
              )}
              {tab.id === 'testbench' && testbenchValidation.errors.length > 0 && (
                <span className="w-2 h-2 bg-red-400 rounded-full" title={`${testbenchValidation.errors.length} validation error${testbenchValidation.errors.length > 1 ? 's' : ''}`} />
              )}
              {tab.id === 'testbench' && testbenchValidation.warnings.length > 0 && testbenchValidation.errors.length === 0 && (
                <span className="w-2 h-2 bg-yellow-400 rounded-full" title={`${testbenchValidation.warnings.length} validation warning${testbenchValidation.warnings.length > 1 ? 's' : ''}`} />
              )}
            </span>
          </button>
        ))}
        
        {/* Tab Info */}
        <div className="flex-1 flex items-center justify-end px-4 py-2 text-xs text-gray-500">
          {/* Validation Status */}
          <div className="mr-4">
            <ValidationStatusIndicator
              isValid={activeTab === 'design' ? designValidation.isValid : testbenchValidation.isValid}
              errorCount={activeTab === 'design' ? designValidation.errors.length : testbenchValidation.errors.length}
              warningCount={activeTab === 'design' ? designValidation.warnings.length : testbenchValidation.warnings.length}
            />
          </div>
          <span className="mr-4">
            {currentTabInfo.filename}
          </span>
          <span className="mr-4">
            Line {currentTabInfo.cursorPosition?.line || 1}, 
            Column {currentTabInfo.cursorPosition?.column || 1}
          </span>
          {hasSelection && (
            <span className={`${isValidSelection ? 'text-blue-600' : 'text-orange-500'}`}>
              ({selectionInfo.length} chars selected)
              {selectionInfo.isMultiLine && ` • ${selectionInfo.lineCount} lines`}
              {!isValidSelection && ' • Invalid selection'}
            </span>
          )}
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 relative">
        <LazyMonacoEditor
          key={activeTab} // Force re-render when tab changes to preserve state
          value={currentTabInfo.content}
          onChange={handleCodeChange}
          onSelectionChange={handleSelectionChange}
          onCursorPositionChange={handleCursorPositionChange}
          cursorPosition={currentTabInfo.cursorPosition}
          theme={theme}
          readOnly={readOnly}
          height={height}
          language="vhdl"
          options={{
            automaticLayout: true,
            scrollBeyondLastLine: false,
            minimap: { enabled: true },
            lineNumbers: 'on',
            renderWhitespace: 'selection',
            bracketPairColorization: { enabled: true },
            guides: {
              bracketPairs: true,
              indentation: true
            }
          }}
        />

        {/* VHDL Validation Feedback */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 max-h-32 overflow-y-auto">
          <VHDLValidator
            code={currentTabInfo.content}
            showInline={true}
            className="p-2"
          />
        </div>

        {/* Dynamic Action Buttons */}
        {(onExplainCode || onModifyCode) && (
          <ActionButtons
            hasSelection={hasSelection}
            isValidSelection={isValidSelection}
            selection={currentSelection}
            activeTab={activeTab}
            onExplain={handleExplainCode}
            onModify={handleModifyCodeRequest}
            isLoading={isAILoading}
            disabled={readOnly}
          />
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-4 py-2 text-xs text-gray-500 bg-gray-50 border-t border-gray-200 rounded-b-lg">
        <div className="flex items-center space-x-4">
          <span>VHDL</span>
          <span>UTF-8</span>
          <span>Spaces: 2</span>
        </div>
        <div className="flex items-center space-x-4">
          {hasSelection && currentSelection && (
            <span className={`${isValidSelection ? 'text-blue-600' : 'text-orange-500'}`}>
              Selection: {currentSelection.startLine}:{currentSelection.startColumn} - {currentSelection.endLine}:{currentSelection.endColumn}
              {!isValidSelection && ' (Invalid)'}
            </span>
          )}
          <span>
            {currentTabInfo.content.split('\n').length} lines
          </span>
        </div>
      </div>

      {/* Modification Modal */}
      {onModifyCode && (
        <ModificationModal
          isOpen={isModificationModalOpen}
          onClose={handleCloseModificationModal}
          onSubmit={handleModifyCodeSubmit}
          selection={currentSelection}
          activeTab={activeTab}
          isLoading={isAILoading}
        />
      )}
    </div>
  );
};

export default CodeEditorPanel;