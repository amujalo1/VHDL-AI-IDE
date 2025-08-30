import React, { useCallback, useEffect } from 'react';
import { PromptInputPanelProps } from '../../types/components';
import PromptInput from './PromptInput';
import AIModelSelector from './AIModelSelector';
import GenerateButton from './GenerateButton';

const PromptInputPanel: React.FC<PromptInputPanelProps> = ({
  onGenerate,
  isLoading,
  availableModels,
  selectedModel,
  onModelChange,
  prompt,
  onPromptChange,
  disabled = false
}) => {
  const handleGenerate = useCallback(() => {
    if (!prompt.trim() || !selectedModel || isLoading || disabled) return;
    
    // Validate prompt length
    if (prompt.trim().length < 10) {
      console.warn('Prompt too short');
      return;
    }
    
    // Validate model selection
    const model = availableModels.find(m => m.id === selectedModel);
    if (!model || !model.isAvailable) {
      console.warn('Selected model is not available');
      return;
    }
    
    onGenerate(prompt.trim(), selectedModel);
  }, [prompt, selectedModel, isLoading, disabled, availableModels, onGenerate]);

  const handleClearPrompt = useCallback(() => {
    onPromptChange('');
  }, [onPromptChange]);

  const handleModelChange = useCallback(async (modelId: string) => {
    try {
      await onModelChange(modelId);
    } catch (error) {
      console.error('Failed to change model:', error);
      // Could show toast notification here
    }
  }, [onModelChange]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+Enter to generate
      if (event.ctrlKey && event.key === 'Enter') {
        event.preventDefault();
        handleGenerate();
      }
      
      // Escape to clear prompt (when focused on prompt input)
      if (event.key === 'Escape' && document.activeElement?.tagName === 'TEXTAREA') {
        event.preventDefault();
        handleClearPrompt();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleGenerate, handleClearPrompt]);

  return (
    <div className="prompt-input-panel bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Generate VHDL Code</h2>
        <p className="text-sm text-gray-600 mt-1">
          Describe your digital logic in natural language
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto">
        {/* AI Model Selection */}
        <div className="flex-shrink-0">
          <AIModelSelector
            models={availableModels}
            selectedModel={selectedModel}
            onModelChange={handleModelChange}
            disabled={disabled || isLoading}
            showStatus={true}
          />
        </div>
        
        {/* Prompt Input */}
        <div className="flex-1 flex flex-col min-h-0">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            VHDL Logic Description
          </label>
          <div className="flex-1">
            <PromptInput
              value={prompt}
              onChange={onPromptChange}
              onClear={handleClearPrompt}
              placeholder="Describe the VHDL logic you want to generate. For example: 'Create a 4-bit counter with enable and reset signals that counts up on rising clock edge.'"
              maxLength={5000}
              minLength={10}
              disabled={disabled || isLoading}
              className="h-full"
            />
          </div>
        </div>
        
        {/* Generate Button */}
        <div className="flex-shrink-0">
          <GenerateButton
            onClick={handleGenerate}
            isLoading={isLoading}
            disabled={disabled}
            prompt={prompt}
            selectedModel={selectedModel}
          />
        </div>
      </div>
      
      {/* Footer with tips */}
      <div className="flex-shrink-0 px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-600">
          <h4 className="font-medium mb-2">Tips for better results:</h4>
          <ul className="space-y-1 list-disc list-inside">
            <li>Specify input and output signals clearly</li>
            <li>Mention clock and reset behavior</li>
            <li>Describe the logic operation step by step</li>
            <li>Include any timing or state requirements</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PromptInputPanel;