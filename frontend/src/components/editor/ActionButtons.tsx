/**
 * Dynamic Action Buttons Component
 * Context-sensitive buttons that appear when code is selected
 * Provides "Explain Code Section" and "Modify Code Section" functionality
 */

import React, { useState, useEffect, useRef } from 'react';
import { EditorSelection, EditorTab } from '../../types/editor';

interface ActionButtonsProps {
  hasSelection: boolean;
  isValidSelection: boolean;
  selection: EditorSelection | null;
  activeTab: EditorTab;
  onExplain: (selection: EditorSelection, tab: EditorTab) => void;
  onModify: (selection: EditorSelection, tab: EditorTab) => void;
  isLoading?: boolean;
  disabled?: boolean;
  position?: {
    top: number;
    left: number;
  };
}

const ActionButtons: React.FC<ActionButtonsProps> = ({
  hasSelection,
  isValidSelection,
  selection,
  activeTab,
  onExplain,
  onModify,
  isLoading = false,
  disabled = false,
  position
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [buttonPosition, setButtonPosition] = useState({ top: 0, left: 0 });
  const buttonsRef = useRef<HTMLDivElement>(null);

  // Show/hide buttons based on selection state
  useEffect(() => {
    if (hasSelection && isValidSelection && selection) {
      setIsVisible(true);
      
      // Use provided position or calculate default position
      if (position) {
        setButtonPosition(position);
      } else {
        // Default positioning logic - could be enhanced with actual editor coordinates
        setButtonPosition({
          top: 100,
          left: 200
        });
      }
    } else {
      setIsVisible(false);
    }
  }, [hasSelection, isValidSelection, selection, position]);

  // Handle explain button click
  const handleExplain = () => {
    if (selection && isValidSelection && !isLoading && !disabled) {
      onExplain(selection, activeTab);
    }
  };

  // Handle modify button click
  const handleModify = () => {
    if (selection && isValidSelection && !isLoading && !disabled) {
      onModify(selection, activeTab);
    }
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isVisible || !selection || !isValidSelection) return;

      // Ctrl/Cmd + E for explain
      if ((event.ctrlKey || event.metaKey) && event.key === 'e') {
        event.preventDefault();
        handleExplain();
      }

      // Ctrl/Cmd + M for modify
      if ((event.ctrlKey || event.metaKey) && event.key === 'm') {
        event.preventDefault();
        handleModify();
      }

      // Escape to hide buttons
      if (event.key === 'Escape') {
        setIsVisible(false);
      }
    };

    if (isVisible) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isVisible, selection, isValidSelection]);

  // Don't render if not visible
  if (!isVisible) {
    return null;
  }

  const buttonBaseClasses = `
    px-3 py-2 text-sm font-medium rounded-md transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-offset-2
    disabled:opacity-50 disabled:cursor-not-allowed
    shadow-lg border
  `;

  const explainButtonClasses = `
    ${buttonBaseClasses}
    bg-blue-600 text-white border-blue-600
    hover:bg-blue-700 hover:border-blue-700
    focus:ring-blue-500
    disabled:bg-blue-400 disabled:border-blue-400
  `;

  const modifyButtonClasses = `
    ${buttonBaseClasses}
    bg-green-600 text-white border-green-600
    hover:bg-green-700 hover:border-green-700
    focus:ring-green-500
    disabled:bg-green-400 disabled:border-green-400
  `;

  return (
    <div
      ref={buttonsRef}
      className="fixed z-50 flex space-x-2 bg-white rounded-lg shadow-xl border border-gray-200 p-2"
      style={{
        top: `${buttonPosition.top}px`,
        left: `${buttonPosition.left}px`,
      }}
      role="toolbar"
      aria-label="Code selection actions"
    >
      {/* Explain Code Section Button */}
      <button
        onClick={handleExplain}
        disabled={disabled || isLoading || !isValidSelection}
        className={explainButtonClasses}
        title="Explain selected code section (Ctrl+E)"
        aria-label="Explain selected code section"
      >
        <div className="flex items-center space-x-2">
          {isLoading ? (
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
          ) : (
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          )}
          <span>Explain Code</span>
        </div>
      </button>

      {/* Modify Code Section Button */}
      <button
        onClick={handleModify}
        disabled={disabled || isLoading || !isValidSelection}
        className={modifyButtonClasses}
        title="Modify selected code section (Ctrl+M)"
        aria-label="Modify selected code section"
      >
        <div className="flex items-center space-x-2">
          {isLoading ? (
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
          ) : (
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          )}
          <span>Modify Code</span>
        </div>
      </button>

      {/* Selection Info */}
      {selection && (
        <div className="flex items-center px-2 py-1 text-xs text-gray-500 bg-gray-50 rounded border">
          <span>
            {selection.selectedText.length} chars
            {selection.endLine > selection.startLine && 
              ` • ${selection.endLine - selection.startLine + 1} lines`
            }
          </span>
        </div>
      )}
    </div>
  );
};

export default ActionButtons;