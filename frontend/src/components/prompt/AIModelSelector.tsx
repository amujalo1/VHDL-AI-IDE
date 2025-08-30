import React, { useState, useRef, useEffect } from 'react';
import { AIModelSelectorProps } from '../../types/components';
import { AIModel } from '../../types/ai';

const AIModelSelector: React.FC<AIModelSelectorProps> = ({
  models,
  selectedModel,
  onModelChange,
  disabled = false,
  showStatus = true
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedModelData = models.find(model => model.id === selectedModel);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleModelSelect = async (modelId: string) => {
    if (disabled || modelId === selectedModel) return;

    setIsLoading(true);
    try {
      await onModelChange(modelId);
    } catch (error) {
      console.error('Failed to change model:', error);
    } finally {
      setIsLoading(false);
      setIsOpen(false);
    }
  };

  const getStatusIcon = (model: AIModel) => {
    if (isLoading && model.id === selectedModel) {
      return (
        <div className="animate-spin w-3 h-3 border border-gray-300 border-t-blue-500 rounded-full" />
      );
    }

    if (model.isAvailable) {
      return (
        <div className="w-2 h-2 bg-green-500 rounded-full" title="Available" />
      );
    } else {
      return (
        <div className="w-2 h-2 bg-red-500 rounded-full" title="Unavailable" />
      );
    }
  };

  const getProviderColor = (provider: string) => {
    const colors: Record<string, string> = {
      'groq': 'bg-orange-100 text-orange-800',
      'openai': 'bg-green-100 text-green-800',
      'claude': 'bg-purple-100 text-purple-800',
      'grok': 'bg-blue-100 text-blue-800',
    };
    return colors[provider.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        AI Model
      </label>
      
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          relative w-full bg-white border border-gray-300 rounded-lg px-4 py-3 text-left
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          transition-all duration-200
          ${disabled 
            ? 'bg-gray-100 cursor-not-allowed opacity-50' 
            : 'hover:border-gray-400 cursor-pointer'
          }
        `}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {showStatus && selectedModelData && getStatusIcon(selectedModelData)}
            
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900">
                {selectedModelData?.name || 'Select a model'}
              </span>
              {selectedModelData && (
                <div className="flex items-center space-x-2 mt-1">
                  <span className={`
                    px-2 py-0.5 rounded-full text-xs font-medium
                    ${getProviderColor(selectedModelData.provider)}
                  `}>
                    {selectedModelData.provider}
                  </span>
                  {!selectedModelData.isAvailable && (
                    <span className="text-xs text-red-600">Unavailable</span>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
              isOpen ? 'transform rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Dropdown Menu */}
      {isOpen && !disabled && (
        <div className="
          absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg
          max-h-60 overflow-auto
        ">
          {models.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500 text-center">
              No models available
            </div>
          ) : (
            <div className="py-1">
              {models.map((model) => (
                <button
                  key={model.id}
                  onClick={() => handleModelSelect(model.id)}
                  disabled={!model.isAvailable}
                  className={`
                    w-full px-4 py-3 text-left flex items-center space-x-3
                    transition-colors duration-150
                    ${model.id === selectedModel
                      ? 'bg-blue-50 text-blue-900'
                      : model.isAvailable
                        ? 'hover:bg-gray-50 text-gray-900'
                        : 'text-gray-400 cursor-not-allowed'
                    }
                  `}
                >
                  {showStatus && getStatusIcon(model)}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium truncate">
                        {model.name}
                      </span>
                      {model.id === selectedModel && (
                        <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`
                        px-2 py-0.5 rounded-full text-xs font-medium
                        ${getProviderColor(model.provider)}
                      `}>
                        {model.provider}
                      </span>
                      {!model.isAvailable && (
                        <span className="text-xs text-red-600">Unavailable</span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
          
          {/* Refresh Models Button */}
          <div className="border-t border-gray-200 px-4 py-2">
            <button
              onClick={() => {
                // This could trigger a refresh of model availability
                // Parent component should handle this
                setIsOpen(false);
              }}
              className="
                w-full text-left text-xs text-gray-500 hover:text-gray-700
                transition-colors duration-150
              "
            >
              Refresh model availability
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIModelSelector;