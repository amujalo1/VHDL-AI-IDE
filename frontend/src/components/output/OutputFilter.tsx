/**
 * Output Filter Component
 * Provides filtering options for output entries
 */

import React from 'react';
import { useAppStore } from '../../store';
import { OutputType } from '../../types/output';

export const OutputFilter: React.FC = () => {
  const { output, setOutputFilter } = useAppStore();
  const { filter } = output;

  const outputTypes: { type: OutputType; label: string; icon: string }[] = [
    { type: 'success', label: 'Success', icon: '✅' },
    { type: 'generation', label: 'Generation', icon: '🔧' },
    { type: 'error', label: 'Errors', icon: '❌' },
    { type: 'warning', label: 'Warnings', icon: '⚠️' },
    { type: 'explanation', label: 'Explanations', icon: '💡' },
    { type: 'modification', label: 'Modifications', icon: '🔧' },
    { type: 'info', label: 'Info', icon: 'ℹ️' },
  ];

  const handleTypeToggle = (type: OutputType) => {
    const currentTypes = filter.types || [];
    const newTypes = currentTypes.includes(type)
      ? currentTypes.filter(t => t !== type)
      : [...currentTypes, type];
    
    setOutputFilter({ types: newTypes });
  };

  const handleSelectAll = () => {
    setOutputFilter({ types: outputTypes.map(t => t.type) });
  };

  const handleSelectNone = () => {
    setOutputFilter({ types: [] });
  };

  return (
    <div className="px-3 sm:px-4 pb-3 border-b border-gray-200 dark:border-gray-700">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
        <span className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
          Filter by type:
        </span>
        <div className="flex space-x-2">
          <button
            onClick={handleSelectAll}
            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 px-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
          >
            All
          </button>
          <button
            onClick={handleSelectNone}
            className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            None
          </button>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {outputTypes.map(({ type, label, icon }) => {
          const isSelected = filter.types?.includes(type) ?? true;
          
          return (
            <button
              key={type}
              onClick={() => handleTypeToggle(type)}
              className={`inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                isSelected
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-700'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <span className="mr-1 text-xs">{icon}</span>
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.slice(0, 3)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};