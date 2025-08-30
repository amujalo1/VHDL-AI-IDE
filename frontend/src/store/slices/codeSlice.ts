/**
 * Code state slice for Zustand store
 */

import { StateCreator } from 'zustand';
import { AppStore, CodeState } from '../../types/state';
import { EditorTab, EditorSelection, EditorTabInfo, CodeHistoryEntry } from '../../types/editor';

export interface CodeSlice {
  code: CodeState;
  updateTabContent: (tab: EditorTab, content: string) => void;
  setSelection: (selection: EditorSelection | null) => void;
  addHistoryEntry: (entry: Omit<CodeHistoryEntry, 'id' | 'timestamp'>) => void;
  restoreFromHistory: (entry: CodeHistoryEntry) => void;
  markSaved: () => void;
  setAutoSave: (enabled: boolean) => void;
  getTabContent: (tab: EditorTab) => string;
  hasUnsavedChanges: () => boolean;
}

export const createCodeSlice: StateCreator<
  AppStore,
  [['zustand/immer', never]],
  [],
  CodeSlice
> = (set, get) => ({
  code: {
    tabs: [
      {
        id: 'design',
        label: 'Design',
        filename: 'design.vhd',
        content: '',
        isDirty: false,
      },
      {
        id: 'testbench',
        label: 'Testbench',
        filename: 'testbench.vhd',
        content: '',
        isDirty: false,
      },
    ],
    currentSelection: null,
    hasUnsavedChanges: false,
    history: [],
    autoSaveEnabled: true,
  },

  updateTabContent: (tab: EditorTab, content: string) =>
    set((state) => {
      const tabInfo = state.code.tabs.find((t) => t.id === tab);
      if (tabInfo) {
        const hasChanged = tabInfo.content !== content;
        const oldContent = tabInfo.content;
        tabInfo.content = content;
        tabInfo.isDirty = hasChanged;
        
        if (hasChanged) {
          state.code.hasUnsavedChanges = true;
          state.user.lastActivity = new Date();
          
          // Add to history if it's a significant change
          if (content.length > 0 && Math.abs(content.length - oldContent.length) > 10) {
            const historyEntry: CodeHistoryEntry = {
              id: crypto.randomUUID(),
              timestamp: new Date(),
              action: 'manual_edit',
              designCode: tab === 'design' ? content : state.code.tabs.find(t => t.id === 'design')?.content || '',
              testbenchCode: tab === 'testbench' ? content : state.code.tabs.find(t => t.id === 'testbench')?.content || '',
              description: `Manual edit in ${tab}.vhd`,
            };
            
            state.code.history.unshift(historyEntry);
            
            // Keep only last 50 history entries
            if (state.code.history.length > 50) {
              state.code.history = state.code.history.slice(0, 50);
            }
          }
        }
      }
    }),

  setSelection: (selection: EditorSelection | null) =>
    set((state) => {
      state.code.currentSelection = selection;
    }),

  addHistoryEntry: (entry: Omit<CodeHistoryEntry, 'id' | 'timestamp'>) =>
    set((state) => {
      const historyEntry: CodeHistoryEntry = {
        ...entry,
        id: crypto.randomUUID(),
        timestamp: new Date(),
      };
      
      state.code.history.unshift(historyEntry);
      
      // Keep only last 50 history entries
      if (state.code.history.length > 50) {
        state.code.history = state.code.history.slice(0, 50);
      }
    }),

  restoreFromHistory: (entry: CodeHistoryEntry) =>
    set((state) => {
      // Update tab contents from history entry
      const designTab = state.code.tabs.find((t) => t.id === 'design');
      const testbenchTab = state.code.tabs.find((t) => t.id === 'testbench');
      
      if (designTab) {
        designTab.content = entry.designCode;
        designTab.isDirty = true;
      }
      
      if (testbenchTab) {
        testbenchTab.content = entry.testbenchCode;
        testbenchTab.isDirty = true;
      }
      
      state.code.hasUnsavedChanges = true;
      state.user.lastActivity = new Date();
      
      // Add restoration to history
      const restorationEntry: CodeHistoryEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        action: 'manual_edit',
        designCode: entry.designCode,
        testbenchCode: entry.testbenchCode,
        description: `Restored from ${entry.timestamp.toLocaleString()}`,
        model: entry.model,
        prompt: entry.prompt,
      };
      
      state.code.history.unshift(restorationEntry);
    }),

  markSaved: () =>
    set((state) => {
      state.code.hasUnsavedChanges = false;
      state.code.lastSaved = new Date();
      
      // Mark all tabs as not modified
      state.code.tabs.forEach((tab) => {
        tab.isDirty = false;
      });
    }),

  setAutoSave: (enabled: boolean) =>
    set((state) => {
      state.code.autoSaveEnabled = enabled;
      state.user.preferences.autoSave = enabled;
    }),

  getTabContent: (tab: EditorTab) => {
    const state = get();
    const tabInfo = state.code.tabs.find((t) => t.id === tab);
    return tabInfo?.content || '';
  },

  hasUnsavedChanges: () => {
    const state = get();
    return state.code.hasUnsavedChanges || state.code.tabs.some((tab) => tab.isDirty);
  },
});