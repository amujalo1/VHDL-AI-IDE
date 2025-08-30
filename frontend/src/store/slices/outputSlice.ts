/**
 * Output state slice for Zustand store
 */

import { StateCreator } from 'zustand';
import { AppStore, OutputState } from '../../types/state';
import { OutputEntry, OutputFilter, OutputDisplayConfig } from '../../types/output';

export interface OutputSlice {
  output: OutputState;
  addOutput: (output: Omit<OutputEntry, 'id' | 'timestamp'>) => void;
  clearOutputs: () => void;
  setOutputFilter: (filter: Partial<OutputFilter>) => void;
  setSearchQuery: (query: string) => void;
  updateDisplayConfig: (config: Partial<OutputDisplayConfig>) => void;
  getFilteredOutputs: () => OutputEntry[];
  exportOutputs: (format: 'json' | 'txt' | 'html' | 'markdown') => string;
  removeOutput: (id: string) => void;
  toggleAutoScroll: () => void;
}

export const createOutputSlice: StateCreator<
  AppStore,
  [['zustand/immer', never]],
  [],
  OutputSlice
> = (set, get) => ({
  output: {
    entries: [],
    filter: {
      types: ['success', 'error', 'explanation', 'modification', 'generation', 'info', 'warning'],
    },
    displayConfig: {
      maxEntries: 100,
      autoScroll: true,
      showTimestamps: true,
      showMetadata: true,
      groupByType: false,
      enableSearch: true,
    },
    isAutoScrollEnabled: true,
    searchQuery: '',
  },

  addOutput: (output: Omit<OutputEntry, 'id' | 'timestamp'>) =>
    set((state) => {
      const newOutput: OutputEntry = {
        ...output,
        id: crypto.randomUUID(),
        timestamp: new Date(),
      };
      
      state.output.entries.unshift(newOutput);
      
      // Enforce max entries limit
      if (state.output.entries.length > state.output.displayConfig.maxEntries) {
        state.output.entries = state.output.entries.slice(0, state.output.displayConfig.maxEntries);
      }
      
      state.user.lastActivity = new Date();
      
      // Add notification for errors
      if (output.type === 'error') {
        state.ui.notifications.push({
          id: crypto.randomUUID(),
          type: 'error',
          title: 'Operation Failed',
          message: output.content.substring(0, 100) + (output.content.length > 100 ? '...' : ''),
          timestamp: new Date(),
          duration: 8000,
        });
      }
    }),

  clearOutputs: () =>
    set((state) => {
      state.output.entries = [];
    }),

  setOutputFilter: (filter: Partial<OutputFilter>) =>
    set((state) => {
      state.output.filter = {
        ...state.output.filter,
        ...filter,
      };
    }),

  setSearchQuery: (query: string) =>
    set((state) => {
      state.output.searchQuery = query;
    }),

  updateDisplayConfig: (config: Partial<OutputDisplayConfig>) =>
    set((state) => {
      state.output.displayConfig = {
        ...state.output.displayConfig,
        ...config,
      };
      
      // If maxEntries changed, trim entries if necessary
      if (config.maxEntries && state.output.entries.length > config.maxEntries) {
        state.output.entries = state.output.entries.slice(0, config.maxEntries);
      }
      
      // Update auto scroll setting
      if (config.autoScroll !== undefined) {
        state.output.isAutoScrollEnabled = config.autoScroll;
      }
    }),

  getFilteredOutputs: () => {
    const state = get();
    let filtered = state.output.entries;
    
    // Filter by types
    if (state.output.filter.types.length > 0) {
      filtered = filtered.filter((entry) => state.output.filter.types.includes(entry.type));
    }
    
    // Filter by date range
    if (state.output.filter.dateRange) {
      const { start, end } = state.output.filter.dateRange;
      filtered = filtered.filter((entry) => {
        const entryDate = new Date(entry.timestamp);
        return entryDate >= start && entryDate <= end;
      });
    }
    
    // Filter by model
    if (state.output.filter.model) {
      filtered = filtered.filter((entry) => entry.model === state.output.filter.model);
    }
    
    // Filter by search query
    const searchQuery = state.output.searchQuery || state.output.filter.searchQuery;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((entry) =>
        entry.content.toLowerCase().includes(query) ||
        (entry.model && entry.model.toLowerCase().includes(query)) ||
        entry.type.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  },

  exportOutputs: (format: 'json' | 'txt' | 'html' | 'markdown') => {
    const state = get();
    const outputs = state.getFilteredOutputs();
    
    switch (format) {
      case 'json':
        return JSON.stringify(outputs, null, 2);
      
      case 'txt':
        return outputs
          .map((entry) => {
            const timestamp = entry.timestamp.toLocaleString();
            const model = entry.model ? ` [${entry.model}]` : '';
            return `[${timestamp}] ${entry.type.toUpperCase()}${model}\n${entry.content}\n${'='.repeat(50)}`;
          })
          .join('\n\n');
      
      case 'html':
        const htmlEntries = outputs
          .map((entry) => {
            const timestamp = entry.timestamp.toLocaleString();
            const model = entry.model ? ` <span class="model">[${entry.model}]</span>` : '';
            return `
              <div class="output-entry ${entry.type}">
                <div class="header">
                  <span class="timestamp">${timestamp}</span>
                  <span class="type">${entry.type.toUpperCase()}</span>
                  ${model}
                </div>
                <div class="content">${entry.content.replace(/\n/g, '<br>')}</div>
              </div>
            `;
          })
          .join('\n');
        
        return `
          <!DOCTYPE html>
          <html>
          <head>
            <title>VHDL AI IDE Output Export</title>
            <style>
              .output-entry { margin: 20px 0; padding: 15px; border-left: 4px solid #ccc; }
              .header { font-weight: bold; margin-bottom: 10px; }
              .timestamp { color: #666; }
              .type { margin-left: 10px; }
              .model { color: #007acc; }
              .error { border-left-color: #f44336; }
              .success { border-left-color: #4caf50; }
              .warning { border-left-color: #ff9800; }
            </style>
          </head>
          <body>
            <h1>VHDL AI IDE Output Export</h1>
            <p>Exported on: ${new Date().toLocaleString()}</p>
            ${htmlEntries}
          </body>
          </html>
        `;
      
      case 'markdown':
        return outputs
          .map((entry) => {
            const timestamp = entry.timestamp.toLocaleString();
            const model = entry.model ? ` \`${entry.model}\`` : '';
            return `## ${entry.type.toUpperCase()}${model}\n\n**${timestamp}**\n\n${entry.content}\n\n---`;
          })
          .join('\n\n');
      
      default:
        return JSON.stringify(outputs, null, 2);
    }
  },

  removeOutput: (id: string) =>
    set((state) => {
      state.output.entries = state.output.entries.filter((entry) => entry.id !== id);
    }),

  toggleAutoScroll: () =>
    set((state) => {
      state.output.isAutoScrollEnabled = !state.output.isAutoScrollEnabled;
      state.output.displayConfig.autoScroll = state.output.isAutoScrollEnabled;
    }),

  // Additional utility functions for output management
  clearOutputsByType: (type: OutputEntry['type']) =>
    set((state) => {
      state.output.entries = state.output.entries.filter((entry) => entry.type !== type);
    }),

  getOutputStats: () => {
    const state = get();
    const entries = state.output.entries;
    const stats = {
      total: entries.length,
      byType: {} as Record<OutputEntry['type'], number>,
      byModel: {} as Record<string, number>,
      averageResponseTime: 0,
      totalTokensUsed: 0,
    };

    entries.forEach((entry) => {
      // Count by type
      stats.byType[entry.type] = (stats.byType[entry.type] || 0) + 1;
      
      // Count by model
      if (entry.model) {
        stats.byModel[entry.model] = (stats.byModel[entry.model] || 0) + 1;
      }
      
      // Sum tokens
      if (entry.metadata?.tokensUsed) {
        stats.totalTokensUsed += entry.metadata.tokensUsed;
      }
    });

    // Calculate average response time
    const entriesWithDuration = entries.filter((entry) => entry.duration);
    if (entriesWithDuration.length > 0) {
      stats.averageResponseTime = 
        entriesWithDuration.reduce((sum, entry) => sum + (entry.duration || 0), 0) / 
        entriesWithDuration.length;
    }

    return stats;
  },

  // Persist output history to localStorage
  saveOutputHistory: () => {
    const state = get();
    try {
      const historyData = {
        entries: state.output.entries.slice(0, 50), // Save only last 50 entries
        timestamp: new Date().toISOString(),
        version: '1.0',
      };
      localStorage.setItem('vhdl-ide-output-history', JSON.stringify(historyData));
      return true;
    } catch (error) {
      console.error('Failed to save output history:', error);
      return false;
    }
  },

  // Load output history from localStorage
  loadOutputHistory: () =>
    set((state) => {
      try {
        const saved = localStorage.getItem('vhdl-ide-output-history');
        if (saved) {
          const historyData = JSON.parse(saved);
          if (historyData.version === '1.0' && Array.isArray(historyData.entries)) {
            // Restore entries with proper Date objects
            const restoredEntries = historyData.entries.map((entry: any) => ({
              ...entry,
              timestamp: new Date(entry.timestamp),
            }));
            state.output.entries = restoredEntries;
            return true;
          }
        }
      } catch (error) {
        console.error('Failed to load output history:', error);
      }
      return false;
    }),
});