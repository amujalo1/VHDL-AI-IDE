/**
 * Modification Prompt Modal Component
 * Modal for entering code modification instructions
 * Includes validation, keyboard shortcuts, and proper UX
 */

import React, { useState, useEffect, useRef } from 'react';
import { EditorSelection, EditorTab } from '../../types/editor';

interface ModificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (instructions: string, selection: EditorSelection, tab: EditorTab) => void;
  selection: EditorSelection | null;
  activeTab: EditorTab;
  isLoading?: boolean;
  maxLength?: number;
  minLength?: number;
}

const ModificationModal: React.FC<ModificationModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  selection,
  activeTab,
  isLoading = false,
  maxLength = 1000,
  minLength = 5
}) => {
  const [instructions, setInstructions] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setInstructions('');
      setError(null);
      // Focus textarea after modal animation
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  // Validate instructions
  useEffect(() => {
    const trimmed = instructions.trim();
    const length = trimmed.length;
    
    if (length === 0) {
      setIsValid(false);
      setError(null);
    } else if (length < minLength) {
      setIsValid(false);
      setError(`Instructions must be at least ${minLength} characters long`);
    } else if (length > maxLength) {
      setIsValid(false);
      setError(`Instructions must be no more than ${maxLength} characters long`);
    } else {
      setIsValid(true);
      setError(null);
    }
  }, [instructions, minLength, maxLength]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;

      // Escape to close
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCancel();
      }

      // Ctrl/Cmd + Enter to submit
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        if (isValid && !isLoading) {
          handleSubmit();
        }
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, isValid, isLoading, instructions]);

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        handleCancel();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Handle form submission
  const handleSubmit = () => {
    if (!isValid || !selection || isLoading) return;
    
    const trimmed = instructions.trim();
    onSubmit(trimmed, selection, activeTab);
  };

  // Handle cancel
  const handleCancel = () => {
    if (!isLoading) {
      onClose();
    }
  };

  // Handle textarea input
  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInstructions(event.target.value);
  };

  // Auto-resize textarea
  const handleTextareaResize = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  // Don't render if not open
  if (!isOpen) {
    return null;
  }

  const characterCount = instructions.length;
  const remainingChars = maxLength - characterCount;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={modalRef}
          className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Modify Code Section
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Describe how you want to modify the selected code
              </p>
            </div>
            <button
              onClick={handleCancel}
              disabled={isLoading}
              className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              aria-label="Close modal"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Selected Code Preview */}
            {selection && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Selected Code ({activeTab}.vhd):
                </label>
                <div className="bg-gray-50 border border-gray-200 rounded-md p-3 max-h-32 overflow-y-auto">
                  <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono">
                    {selection.selectedText}
                  </pre>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Lines {selection.startLine}-{selection.endLine} • {selection.selectedText.length} characters
                </p>
              </div>
            )}

            {/* Instructions Input */}
            <div className="mb-4">
              <label htmlFor="instructions" className="block text-sm font-medium text-gray-700 mb-2">
                Modification Instructions:
              </label>
              <textarea
                ref={textareaRef}
                id="instructions"
                value={instructions}
                onChange={handleInputChange}
                onInput={handleTextareaResize}
                disabled={isLoading}
                placeholder="Describe how you want to modify the selected code. For example: 'Add error handling', 'Change the data type to std_logic_vector', 'Add comments explaining the logic'..."
                className={`
                  w-full px-3 py-2 border rounded-md shadow-sm resize-none min-h-[120px] max-h-[300px]
                  focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                  disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
                  ${error ? 'border-red-300' : 'border-gray-300'}
                `}
                rows={5}
              />
              
              {/* Character Count */}
              <div className="flex justify-between items-center mt-2">
                <div>
                  {error && (
                    <p className="text-sm text-red-600">{error}</p>
                  )}
                </div>
                <p className={`text-xs ${remainingChars < 50 ? 'text-orange-600' : 'text-gray-500'}`}>
                  {characterCount}/{maxLength} characters
                </p>
              </div>
            </div>

            {/* Help Text */}
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4">
              <h4 className="text-sm font-medium text-blue-800 mb-1">Tips for better results:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Be specific about what changes you want</li>
                <li>• Mention VHDL-specific requirements (signal types, timing, etc.)</li>
                <li>• Include context about the intended functionality</li>
                <li>• Use clear, concise language</li>
              </ul>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
            <div className="text-sm text-gray-500">
              Press <kbd className="px-2 py-1 bg-gray-200 rounded text-xs">Ctrl+Enter</kbd> to submit,{' '}
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs">Esc</kbd> to cancel
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={handleCancel}
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
              
              <button
                onClick={handleSubmit}
                disabled={!isValid || isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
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
                    <span>Modifying...</span>
                  </div>
                ) : (
                  'Modify Code'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModificationModal;