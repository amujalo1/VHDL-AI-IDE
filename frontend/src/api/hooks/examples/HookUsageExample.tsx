/**
 * Example component showing how to use the React Query hooks
 * This is for documentation purposes and demonstrates best practices
 */

import React, { useState } from 'react';
import {
  useModels,
  useGenerateCode,
  useExplainCode,
  useModifyCode,
  useHealth,
  useAutoReconnect,
} from '../index';
import { useAppStore } from '../../../store';

export const HookUsageExample: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  
  // Get state from store
  const { ui, code } = useAppStore();
  const { setSelectedModel: setStoreSelectedModel } = useAppStore();
  
  // Fetch available models
  const { 
    data: modelsData, 
    isLoading: modelsLoading, 
    error: modelsError,
    refetch: refetchModels 
  } = useModels();
  
  // Health check and auto-reconnect
  const { data: healthData, isLoading: healthLoading } = useHealth();
  useAutoReconnect(true);
  
  // AI operation mutations
  const generateMutation = useGenerateCode();
  const explainMutation = useExplainCode();
  const modifyMutation = useModifyCode();
  
  // Handle model selection
  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    setStoreSelectedModel(modelId);
  };
  
  // Handle code generation
  const handleGenerate = () => {
    if (!prompt.trim() || !selectedModel) return;
    
    generateMutation.mutate({
      prompt: prompt.trim(),
      model: selectedModel,
    });
  };
  
  // Handle code explanation
  const handleExplain = () => {
    const currentTab = code.tabs.find(tab => tab.id === ui.activeTab);
    if (!currentTab?.content || !selectedModel) return;
    
    explainMutation.mutate({
      code: currentTab.content,
      model: selectedModel,
      context: `Explaining ${ui.activeTab} code`,
    });
  };
  
  // Handle code modification
  const handleModify = (modificationPrompt: string) => {
    const currentTab = code.tabs.find(tab => tab.id === ui.activeTab);
    if (!currentTab?.content || !selectedModel || !modificationPrompt.trim()) return;
    
    modifyMutation.mutate({
      originalCode: currentTab.content,
      modificationPrompt: modificationPrompt.trim(),
      model: selectedModel,
      tab: ui.activeTab,
    });
  };
  
  // Get available models
  const availableModels = modelsData?.success ? modelsData.data.filter(m => m.isAvailable) : [];
  
  // Check if any operation is in progress
  const isOperationInProgress = generateMutation.isPending || 
                               explainMutation.isPending || 
                               modifyMutation.isPending;
  
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">React Query Hooks Example</h1>
      
      {/* Connection Status */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Connection Status</h2>
        {healthLoading ? (
          <p>Checking connection...</p>
        ) : healthData?.success ? (
          <p className="text-green-600">✅ Connected to server</p>
        ) : (
          <p className="text-red-600">❌ Disconnected from server</p>
        )}
      </div>
      
      {/* Models Section */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">AI Models</h2>
        {modelsLoading ? (
          <p>Loading models...</p>
        ) : modelsError ? (
          <div>
            <p className="text-red-600">Failed to load models</p>
            <button 
              onClick={() => refetchModels()}
              className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Retry
            </button>
          </div>
        ) : (
          <div>
            <select 
              value={selectedModel} 
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full p-2 border rounded"
            >
              <option value="">Select a model...</option>
              {availableModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider})
                </option>
              ))}
            </select>
            <p className="mt-2 text-sm text-gray-600">
              {availableModels.length} models available
            </p>
          </div>
        )}
      </div>
      
      {/* Code Generation */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Code Generation</h2>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the VHDL code you want to generate..."
          className="w-full p-2 border rounded h-24 mb-2"
        />
        <button
          onClick={handleGenerate}
          disabled={!prompt.trim() || !selectedModel || isOperationInProgress}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400"
        >
          {generateMutation.isPending ? 'Generating...' : 'Generate Code'}
        </button>
        
        {generateMutation.isError && (
          <p className="mt-2 text-red-600">
            Generation failed: {generateMutation.error?.message}
          </p>
        )}
      </div>
      
      {/* Code Explanation */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Code Explanation</h2>
        <p className="mb-2 text-sm text-gray-600">
          Current tab: {ui.activeTab} 
          {code.tabs.find(tab => tab.id === ui.activeTab)?.content ? 
            ` (${code.tabs.find(tab => tab.id === ui.activeTab)?.content.length} characters)` : 
            ' (empty)'
          }
        </p>
        <button
          onClick={handleExplain}
          disabled={!code.tabs.find(tab => tab.id === ui.activeTab)?.content || 
                   !selectedModel || 
                   isOperationInProgress}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
        >
          {explainMutation.isPending ? 'Explaining...' : 'Explain Current Code'}
        </button>
        
        {explainMutation.isError && (
          <p className="mt-2 text-red-600">
            Explanation failed: {explainMutation.error?.message}
          </p>
        )}
      </div>
      
      {/* Code Modification */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Code Modification</h2>
        <button
          onClick={() => {
            const modificationPrompt = prompt('Enter modification instructions:');
            if (modificationPrompt) {
              handleModify(modificationPrompt);
            }
          }}
          disabled={!code.tabs.find(tab => tab.id === ui.activeTab)?.content || 
                   !selectedModel || 
                   isOperationInProgress}
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-400"
        >
          {modifyMutation.isPending ? 'Modifying...' : 'Modify Current Code'}
        </button>
        
        {modifyMutation.isError && (
          <p className="mt-2 text-red-600">
            Modification failed: {modifyMutation.error?.message}
          </p>
        )}
      </div>
      
      {/* Operation Status */}
      {isOperationInProgress && (
        <div className="mb-6 p-4 bg-yellow-100 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Operation in Progress</h2>
          <p>Please wait while the AI processes your request...</p>
          {ui.loadingMessage && (
            <p className="text-sm text-gray-600 mt-1">{ui.loadingMessage}</p>
          )}
        </div>
      )}
      
      {/* Usage Tips */}
      <div className="mt-8 p-4 bg-blue-50 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Usage Tips</h2>
        <ul className="list-disc list-inside space-y-1 text-sm">
          <li>Select a model before performing any AI operations</li>
          <li>The hooks automatically handle loading states and errors</li>
          <li>Operations are automatically added to the output panel</li>
          <li>Code changes are automatically saved to the editor tabs</li>
          <li>All operations are tracked in the operation history</li>
          <li>The system automatically reconnects if the connection is lost</li>
        </ul>
      </div>
    </div>
  );
};