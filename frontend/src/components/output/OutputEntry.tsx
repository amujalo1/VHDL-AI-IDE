/**
 * Output Entry Component
 * Displays individual output entries with different types and formatting
 */

import React, { useState } from 'react';
import { OutputEntry } from '../../types/output';
import { formatDistanceToNow } from 'date-fns';
import { CodeBlock } from './CodeBlock';

interface OutputEntryProps {
  entry: OutputEntry;
  onCopy: () => void;
  showTimestamp: boolean;
  showMetadata: boolean;
}

export const OutputEntryComponent: React.FC<OutputEntryProps> = ({
  entry,
  onCopy,
  showTimestamp,
  showMetadata,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'success':
      case 'generation':
        return '✅';
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'explanation':
        return '💡';
      case 'modification':
        return '🔧';
      case 'info':
        return 'ℹ️';
      default:
        return '📝';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'success':
      case 'generation':
        return 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20';
      case 'error':
        return 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20';
      case 'warning':
        return 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20';
      case 'explanation':
        return 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20';
      case 'modification':
        return 'border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-900/20';
      case 'info':
        return 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50';
      default:
        return 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800';
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(entry.content);
      setCopySuccess(true);
      onCopy();
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
  };

  const isLongContent = entry.content.length > 500;
  const shouldTruncate = isLongContent && !isExpanded;
  const displayContent = shouldTruncate 
    ? entry.content.substring(0, 500) + '...'
    : entry.content;

  const hasCodeContent = entry.content.includes('entity ') || 
                        entry.content.includes('architecture ') ||
                        entry.content.includes('library ') ||
                        entry.content.includes('signal ') ||
                        entry.content.includes('process ');

  return (
    <div className={`border rounded-lg p-3 sm:p-4 ${getTypeColor(entry.type)} transition-all duration-200 hover:shadow-md`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2 min-w-0 flex-1">
          <span className="text-base sm:text-lg flex-shrink-0">{getTypeIcon(entry.type)}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span className="font-medium text-gray-900 dark:text-gray-100 capitalize text-sm sm:text-base">
                {entry.type === 'generation' ? 'Code Generated' : entry.type}
              </span>
              {showTimestamp && (
                <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex-shrink-0">
                  {formatTimestamp(entry.timestamp)}
                </span>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0 ml-2">
          {isLongContent && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors px-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20"
            >
              {isExpanded ? 'Less' : 'More'}
            </button>
          )}
          <button
            onClick={handleCopy}
            className="p-1.5 sm:p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
            title="Copy to clipboard"
          >
            {copySuccess ? (
              <span className="text-green-600 dark:text-green-400 text-sm">✓</span>
            ) : (
              <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="text-gray-800 dark:text-gray-200">
        {hasCodeContent ? (
          <CodeBlock
            code={displayContent}
            language="vhdl"
            showLineNumbers={true}
            maxHeight="400px"
          />
        ) : (
          <div className="whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed break-words">
            {displayContent}
          </div>
        )}
      </div>

      {/* Metadata */}
      {showMetadata && entry.metadata && (
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-4 text-xs text-gray-500 dark:text-gray-400">
            {entry.model && (
              <span className="flex items-center min-w-0">
                <span className="font-medium flex-shrink-0">Model:</span>
                <span className="ml-1 px-1.5 sm:px-2 py-0.5 sm:py-1 bg-gray-200 dark:bg-gray-700 rounded text-xs truncate">
                  {entry.model}
                </span>
              </span>
            )}
            {entry.duration && (
              <span className="flex items-center">
                <span className="font-medium">Duration:</span>
                <span className="ml-1">{entry.duration}ms</span>
              </span>
            )}
            {entry.metadata.tokensUsed && (
              <span className="flex items-center">
                <span className="font-medium">Tokens:</span>
                <span className="ml-1">{entry.metadata.tokensUsed}</span>
              </span>
            )}
            {entry.metadata.codeLength && (
              <span className="flex items-center">
                <span className="font-medium">Length:</span>
                <span className="ml-1">{entry.metadata.codeLength} chars</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};