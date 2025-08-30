import React, { useState, useRef, useEffect } from 'react';
import { PromptInputProps } from '../../types/components';
import { validatePrompt, formatValidationErrors } from '../../utils/validation';

const PromptInput: React.FC<PromptInputProps> = ({
  value,
  onChange,
  onClear,
  placeholder = "Describe the VHDL logic you want to generate...",
  maxLength = 5000,
  minLength = 10,
  disabled = false,
  className = ""
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [characterCount, setCharacterCount] = useState(value.length);
  const [isValid, setIsValid] = useState(true);
  const [validationMessage, setValidationMessage] = useState('');

  // Auto-resize functionality
  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 300)}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    
    // Update character count
    setCharacterCount(newValue.length);
    
    // Enhanced validation using validation utilities
    const validation = validatePrompt(newValue);
    
    if (!validation.isValid) {
      setIsValid(false);
      setValidationMessage(formatValidationErrors(validation.errors));
    } else {
      setIsValid(true);
      setValidationMessage('');
    }
    
    onChange(newValue);
    adjustHeight();
  };

  const handleClear = () => {
    setCharacterCount(0);
    setIsValid(true);
    setValidationMessage('');
    onClear();
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Allow Ctrl+Enter to submit (can be used by parent component)
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      // Parent can listen for this event if needed
    }
  };

  return (
    <div className={`prompt-input-container ${className}`}>
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className={`
            w-full px-4 py-3 border rounded-lg resize-none transition-all duration-200
            min-h-[120px] max-h-[300px] overflow-y-auto
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            ${isValid 
              ? 'border-gray-300 focus:border-blue-500' 
              : 'border-red-300 focus:border-red-500 focus:ring-red-500'
            }
            ${disabled 
              ? 'bg-gray-100 cursor-not-allowed opacity-50' 
              : 'bg-white hover:border-gray-400'
            }
            font-mono text-sm leading-relaxed
          `}
          style={{ 
            fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
            lineHeight: '1.5'
          }}
        />
        
        {/* Clear button */}
        {value && !disabled && (
          <button
            onClick={handleClear}
            className="
              absolute top-3 right-3 p-1 rounded-full
              text-gray-400 hover:text-gray-600 hover:bg-gray-100
              transition-colors duration-200
            "
            title="Clear input"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      
      {/* Character count and validation */}
      <div className="flex justify-between items-center mt-2 text-sm">
        <div className="flex items-center space-x-2">
          {validationMessage && (
            <span className="text-red-500 flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {validationMessage}
            </span>
          )}
        </div>
        
        <span className={`
          ${characterCount > maxLength * 0.9 ? 'text-orange-500' : 'text-gray-500'}
          ${characterCount > maxLength ? 'text-red-500' : ''}
        `}>
          {characterCount}/{maxLength}
        </span>
      </div>
      
      {/* Helper text */}
      <div className="mt-2 text-xs text-gray-500">
        <p>Describe your VHDL logic in natural language. Be specific about inputs, outputs, and behavior.</p>
        <p className="mt-1">
          <kbd className="px-1 py-0.5 bg-gray-100 rounded text-xs">Ctrl+Enter</kbd> for quick submit
        </p>
      </div>
    </div>
  );
};

export default PromptInput;