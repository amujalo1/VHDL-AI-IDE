/**
 * Output Panel Component
 * Displays AI responses, explanations, and error messages with scrollable content
 */

import React, { useRef, useEffect } from 'react';
import { OutputEntry } from '../../types/output';
import { OutputPanelProps } from '../../types/components';
import { useAppStore, useOutputActions } from '../../store';
import { OutputEntryComponent } from './OutputEntry';
import { OutputHeader } from './OutputHeader';
import { OutputFilter } from './OutputFilter';
import { LoadingSpinner } from '../common/LoadingSpinner';

export const OutputPanel: React.FC<OutputPanelProps> = ({
  outputs,
  isLoading,
  onClear,
  onCopyOutput,
  maxHeight = '400px',
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { output } = useAppStore();
  const { setSearchQuery, updateDisplayConfig } = useOutputActions();
  const { displayConfig, isAutoScrollEnabled, searchQuery } = output;

  // Auto-scroll to bottom when new outputs are added
  useEffect(() => {
    if (isAutoScrollEnabled && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [outputs, isAutoScrollEnabled]);

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all output history?')) {
      onClear();
    }
  };

  const handleToggleAutoScroll = () => {
    updateDisplayConfig({ autoScroll: !isAutoScrollEnabled });
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  const filteredOutputs = outputs.filter((entry) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      entry.content.toLowerCase().includes(query) ||
      entry.type.toLowerCase().includes(query) ||
      (entry.model && entry.model.toLowerCase().includes(query))
    );
  });

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
      {/* Header */}
      <OutputHeader
        outputCount={filteredOutputs.length}
        totalCount={outputs.length}
        onClear={handleClearAll}
        isAutoScrollEnabled={isAutoScrollEnabled}
        onToggleAutoScroll={handleToggleAutoScroll}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        showSearch={displayConfig.enableSearch}
      />

      {/* Filter */}
      {displayConfig.enableSearch && (
        <OutputFilter />
      )}

      {/* Content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-2 sm:space-y-3 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent"
        style={{ maxHeight }}
      >
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="medium" />
            <span className="ml-2 text-sm sm:text-base text-gray-600 dark:text-gray-400">
              Processing request...
            </span>
          </div>
        )}

        {filteredOutputs.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-gray-500 dark:text-gray-400 px-4">
            <div className="text-3xl sm:text-4xl mb-4">📝</div>
            <p className="text-base sm:text-lg font-medium mb-2 text-center">No output yet</p>
            <p className="text-xs sm:text-sm text-center max-w-md leading-relaxed">
              {searchQuery
                ? `No results found for "${searchQuery}"`
                : 'Generate code, explain sections, or modify code to see AI responses here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {filteredOutputs.map((entry) => (
              <OutputEntryComponent
                key={entry.id}
                entry={entry}
                onCopy={() => onCopyOutput(entry.id)}
                showTimestamp={displayConfig.showTimestamps}
                showMetadata={displayConfig.showMetadata}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer with stats */}
      {filteredOutputs.length > 0 && (
        <div className="px-3 sm:px-4 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center justify-between">
            <span>
              {filteredOutputs.length} {filteredOutputs.length === 1 ? 'entry' : 'entries'}
              {searchQuery && ` matching "${searchQuery}"`}
            </span>
            {outputs.length !== filteredOutputs.length && (
              <span className="text-gray-400 dark:text-gray-500">
                {outputs.length} total
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};