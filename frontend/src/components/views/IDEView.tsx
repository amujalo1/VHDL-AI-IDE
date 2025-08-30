import React, { useState, useCallback, useEffect } from 'react';
import { useAppStore } from '../../store';
import { useGenerateCode, useExplainCode, useModifyCode } from '../../api/hooks/useAIOperations';
import { useModels } from '../../api/hooks/useModels';
import { useHealth } from '../../api/hooks/useHealth';
import { useAutoSave, useAutoSaveStatus } from '../../hooks/useAutoSave';
import PromptInputPanel from '../prompt/PromptInputPanel';
import CodeEditorPanel from '../editor/CodeEditorPanel';
import { OutputPanel } from '../output/OutputPanel';
import ActionButtons from '../editor/ActionButtons';
import ModificationModal from '../editor/ModificationModal';
import { EditorSelection } from '../../types/editor';
import { GenerateCodeRequest, ExplainCodeRequest, ModifyCodeRequest } from '../../types/ai';

const IDEView: React.FC = () => {
  // Store state
  const {
    // UI state
    ui: { activeTab, isLoading },
    setActiveTab,

    // Code state
    code: { tabs, currentSelection },
    updateTabContent,
    setSelection,

    // AI state
    ai: { selectedModel, availableModels },
    setSelectedModel,

    // Output state
    output: { entries: outputs },
    clearOutputs,

    // Session state
    session: { connectionStatus },
  } = useAppStore();

  // Local state
  const [prompt, setPrompt] = useState('');
  const [isModificationModalOpen, setIsModificationModalOpen] = useState(false);
  const [modificationContext, setModificationContext] = useState<{
    selection: EditorSelection;
    tab: 'design' | 'testbench';
  } | null>(null);

  // Auto-save functionality
  const { status: autoSaveStatus, manualSave, forceSave } = useAutoSave({
    enabled: true,
    interval: 30000, // 30 seconds
    saveOnChange: true,
    saveOnBlur: true,
    debounceDelay: 2000, // 2 seconds
    onSave: (success, error) => {
      if (!success && error) {
        console.error('Auto-save failed:', error);
      }
    },
  });

  const saveStatus = useAutoSaveStatus();

  // API hooks
  const generateCodeMutation = useGenerateCode();
  const explainCodeMutation = useExplainCode();
  const modifyCodeMutation = useModifyCode();
  const { data: modelsData, isLoading: modelsLoading, error: modelsError } = useModels();
  useHealth(); // Keep the hook active for health monitoring

  // Get current tab content
  const designTab = tabs.find(tab => tab.id === 'design');
  const testbenchTab = tabs.find(tab => tab.id === 'testbench');

  // Handle code generation
  const handleGenerate = useCallback(async (promptText: string, modelId: string) => {
    if (!promptText.trim() || !modelId) return;

    const request: GenerateCodeRequest = {
      prompt: promptText.trim(),
      model: modelId,
    };

    try {
      await generateCodeMutation.mutateAsync(request);
      // Success handling is done in the mutation's onSuccess callback
    } catch (error) {
      console.error('Code generation failed:', error);
      // Error handling is done in the mutation's onError callback
    }
  }, [generateCodeMutation]);

  // Handle code explanation
  const handleExplain = useCallback(async (selection: EditorSelection, tab: 'design' | 'testbench') => {
    if (!selection.selectedText.trim() || !selectedModel) return;

    const request: ExplainCodeRequest = {
      code: selection.selectedText,
      model: selectedModel,
      context: `This code is from the ${tab} file.`,
    };

    try {
      await explainCodeMutation.mutateAsync(request);
      // Clear selection after explanation
      setSelection(null);
    } catch (error) {
      console.error('Code explanation failed:', error);
    }
  }, [explainCodeMutation, selectedModel, setSelection]);

  // Handle code modification
  const handleModify = useCallback((selection: EditorSelection, tab: 'design' | 'testbench') => {
    setModificationContext({ selection, tab });
    setIsModificationModalOpen(true);
  }, []);

  // Handle modification submission
  const handleModificationSubmit = useCallback(async (modificationPrompt: string) => {
    if (!modificationContext || !selectedModel || !modificationPrompt.trim()) return;

    const { selection, tab } = modificationContext;

    const request: ModifyCodeRequest = {
      originalCode: selection.selectedText,
      modificationPrompt: modificationPrompt.trim(),
      model: selectedModel,
      context: `This code is from the ${tab} file.`,
    };

    try {
      await modifyCodeMutation.mutateAsync({ ...request, tab });
      // Clear selection and close modal after modification
      setSelection(null);
      setIsModificationModalOpen(false);
      setModificationContext(null);
    } catch (error) {
      console.error('Code modification failed:', error);
    }
  }, [modificationContext, selectedModel, modifyCodeMutation, setSelection]);

  // Handle modification modal close
  const handleModificationCancel = useCallback(() => {
    setIsModificationModalOpen(false);
    setModificationContext(null);
  }, []);

  // Handle model change
  const handleModelChange = useCallback(async (modelId: string) => {
    setSelectedModel(modelId);
  }, [setSelectedModel]);

  // Handle editor selection change
  const handleSelectionChange = useCallback((selection: EditorSelection | null, tab?: 'design' | 'testbench') => {
    setSelection(selection);
  }, [setSelection]);

  // Handle tab change
  const handleTabChange = useCallback((tabId: 'design' | 'testbench') => {
    setActiveTab(tabId);
  }, [setActiveTab]);

  // Handle code change
  const handleCodeChange = useCallback((tabId: 'design' | 'testbench', content: string) => {
    updateTabContent(tabId, content);
  }, [updateTabContent]);

  // Handle output panel actions
  const handleClearOutputs = useCallback(() => {
    clearOutputs();
  }, [clearOutputs]);

  const handleCopyOutput = useCallback(async (outputId: string) => {
    const output = outputs.find(entry => entry.id === outputId);
    if (output) {
      try {
        await navigator.clipboard.writeText(output.content);
        // Could add a toast notification here if needed
      } catch (error) {
        console.error('Failed to copy output to clipboard:', error);
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = output.content;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    }
  }, [outputs]);

  // Update available models when data changes
  useEffect(() => {
    if (modelsData?.success && modelsData.data) {
      // Models are updated in the useModels hook's onSuccess callback
    }
  }, [modelsData]);

  // Auto-select first available model if none selected
  useEffect(() => {
    if (!selectedModel && availableModels.length > 0) {
      const firstAvailable = availableModels.find(model => model.isAvailable);
      if (firstAvailable) {
        setSelectedModel(firstAvailable.id);
      }
    }
  }, [selectedModel, availableModels, setSelectedModel]);

  // Check if we have a valid selection for action buttons
  const hasValidSelection = currentSelection &&
    currentSelection.selectedText.trim().length > 0 &&
    currentSelection.selectedText.trim().length <= 10000;

  // Determine loading state
  const isAnyLoading = isLoading ||
    generateCodeMutation.isPending ||
    explainCodeMutation.isPending ||
    modifyCodeMutation.isPending ||
    modelsLoading;

  return (
    <div className="h-full">
      {/* Connection status indicator */}
      {connectionStatus !== 'connected' && (
        <div className={`px-4 py-2 text-sm text-center ${connectionStatus === 'reconnecting'
          ? 'bg-yellow-100 text-yellow-800'
          : 'bg-red-100 text-red-800'
          }`}>
          {connectionStatus === 'reconnecting'
            ? 'Reconnecting to server...'
            : 'Disconnected from server. Some features may not work.'
          }
        </div>
      )}

      {/* Auto-save status indicator */}
      {(autoSaveStatus.isSaving || saveStatus.status !== 'idle') && (
        <div className={`px-4 py-2 text-sm text-center ${saveStatus.status === 'error'
          ? 'bg-red-100 text-red-800'
          : saveStatus.status === 'saved'
            ? 'bg-green-100 text-green-800'
            : 'bg-blue-100 text-blue-800'
          }`}>
          {autoSaveStatus.isSaving ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Saving...
            </span>
          ) : (
            saveStatus.message
          )}
        </div>
      )}

      {/* Three-panel layout container */}
      <div className="h-full flex flex-col lg:flex-row">
        {/* Left Panel - Prompt Input */}
        <div className="w-full lg:w-1/3 border-r border-gray-200 bg-white">
          <PromptInputPanel
            onGenerate={handleGenerate}
            isLoading={isAnyLoading}
            availableModels={availableModels}
            selectedModel={selectedModel}
            onModelChange={handleModelChange}
            prompt={prompt}
            onPromptChange={setPrompt}
            disabled={connectionStatus !== 'connected'}
          />
        </div>

        {/* Right Panel Container - Code Editor and Output */}
        <div className="flex-1 flex flex-col lg:flex-row">
          {/* Center Panel - Code Editor */}
          <div className="flex-1 lg:w-2/3 border-r border-gray-200 bg-white relative">
            <CodeEditorPanel
              designCode={designTab?.content || ''}
              testbenchCode={testbenchTab?.content || ''}
              onCodeChange={handleCodeChange}
              onSelectionChange={handleSelectionChange}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              readOnly={isAnyLoading}
              onExplainCode={handleExplain}
              onModifyCode={(instructions, selection, tab) => {
                // Handle inline modification
                setModificationContext({ selection, tab });
                handleModificationSubmit(instructions);
              }}
              isAILoading={explainCodeMutation.isPending || modifyCodeMutation.isPending}
            />

            {/* Action Buttons - positioned over the editor */}
            <ActionButtons
              hasSelection={!!currentSelection}
              isValidSelection={!!hasValidSelection}
              selection={currentSelection}
              activeTab={activeTab}
              onExplain={handleExplain}
              onModify={handleModify}
              isLoading={explainCodeMutation.isPending || modifyCodeMutation.isPending}
              disabled={connectionStatus !== 'connected' || !selectedModel}
            />
          </div>

          {/* Right Panel - Output */}
          <div className="w-full lg:w-1/3 bg-white">
            <OutputPanel
              outputs={outputs}
              isLoading={isAnyLoading}
              onClear={handleClearOutputs}
              onCopyOutput={handleCopyOutput}
            />
          </div>
        </div>
      </div>

      {/* Modification Modal */}
      <ModificationModal
        isOpen={isModificationModalOpen}
        onClose={handleModificationCancel}
        onSubmit={(instructions, selection, tab) => {
          handleModificationSubmit(instructions);
        }}
        isLoading={modifyCodeMutation.isPending}
        selection={modificationContext?.selection || null}
        activeTab={modificationContext?.tab || 'design'}
      />

      {/* Error display for critical errors */}
      {modelsError && (
        <div className="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded shadow-lg max-w-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium">Failed to load AI models</h3>
              <p className="text-sm mt-1">Please check your connection and try refreshing the page.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IDEView