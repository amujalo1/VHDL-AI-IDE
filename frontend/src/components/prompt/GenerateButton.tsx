import React from 'react';

interface GenerateButtonProps {
  onClick: () => void;
  isLoading: boolean;
  disabled: boolean;
  prompt: string;
  selectedModel: string;
  className?: string;
}

const GenerateButton: React.FC<GenerateButtonProps> = ({
  onClick,
  isLoading,
  disabled,
  prompt,
  selectedModel,
  className = ""
}) => {
  const isFormValid = prompt.trim().length >= 10 && selectedModel && !isLoading;
  const isDisabled = disabled || !isFormValid;

  const getButtonText = () => {
    if (isLoading) return 'Generating...';
    if (!prompt.trim()) return 'Enter a prompt';
    if (prompt.trim().length < 10) return 'Prompt too short';
    if (!selectedModel) return 'Select a model';
    return 'Generate Code';
  };

  const getLoadingIcon = () => (
    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );

  const getIcon = () => {
    if (isLoading) return getLoadingIcon();
    
    return (
      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M13 10V3L4 14h7v7l9-11h-7z"
        />
      </svg>
    );
  };

  return (
    <div className={`generate-button-container ${className}`}>
      <button
        type="button"
        onClick={onClick}
        disabled={isDisabled}
        className={`
          w-full flex items-center justify-center px-6 py-3 rounded-lg font-medium text-sm
          transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2
          ${isDisabled
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : isLoading
              ? 'bg-blue-600 text-white cursor-wait'
              : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg focus:ring-blue-500'
          }
        `}
      >
        {getIcon()}
        {getButtonText()}
      </button>
      
      {/* Progress indicator */}
      {isLoading && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Generating VHDL code...</span>
            <span className="animate-pulse">●●●</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
          </div>
        </div>
      )}
      
      {/* Validation messages */}
      {!isLoading && (
        <div className="mt-2 text-xs text-gray-500">
          {!prompt.trim() && (
            <p className="flex items-center text-gray-400">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Enter a description of the VHDL logic you want to generate
            </p>
          )}
          {prompt.trim() && prompt.trim().length < 10 && (
            <p className="flex items-center text-orange-500">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Prompt must be at least 10 characters long
            </p>
          )}
          {!selectedModel && prompt.trim().length >= 10 && (
            <p className="flex items-center text-orange-500">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Please select an AI model
            </p>
          )}
          {isFormValid && !isLoading && (
            <p className="flex items-center text-green-600">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Ready to generate VHDL code
            </p>
          )}
        </div>
      )}
      
      {/* Keyboard shortcut hint */}
      {isFormValid && !isLoading && (
        <div className="mt-2 text-xs text-gray-400 text-center">
          Press <kbd className="px-1 py-0.5 bg-gray-100 rounded text-xs">Ctrl+Enter</kbd> to generate
        </div>
      )}
    </div>
  );
};

export default GenerateButton;