/**
 * Main Zustand store for application state management
 */

import { create } from 'zustand';
import { devtools, persist, subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { AppStore, AppState } from '../types/state';
import { createUISlice } from './slices/uiSlice';
import { createCodeSlice } from './slices/codeSlice';
import { createAISlice } from './slices/aiSlice';
import { createOutputSlice } from './slices/outputSlice';
import { createUserSlice } from './slices/userSlice';
import { createSessionSlice } from './slices/sessionSlice';

// Initial state
const initialState: AppState = {
  ui: {
    activeTab: 'design',
    isLoading: false,
    sidebarOpen: true,
    settingsOpen: false,
    historyPanelOpen: false,
    modificationModalOpen: false,
    theme: 'light',
    layout: 'desktop',
    notifications: [],
  },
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
  ai: {
    availableModels: [],
    selectedModel: '',
    operations: [],
    providers: {},
    lastUsedModels: [],
  },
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
  user: {
    preferences: {
      defaultModel: '',
      editorTheme: 'vs-dark',
      fontSize: 14,
      autoSave: true,
      showLineNumbers: true,
      wordWrap: true,
      minimap: true,
      lineNumbers: true,
      bracketMatching: true,
      autoIndent: true,
      tabSize: 2,
      insertSpaces: true,
      notifications: {
        enabled: true,
        position: 'top-right',
        duration: 5000,
      },
      privacy: {
        analytics: false,
        crashReporting: false,
      },
    },
    sessionId: '',
    isAuthenticated: false,
    lastActivity: new Date(),
  },
  session: {
    id: '',
    createdAt: new Date(),
    lastActivity: new Date(),
    isActive: true,
    connectionStatus: 'connected',
    errors: [],
  },
};

// Create the store with all slices
export const useAppStore = create<AppStore>()(
  devtools(
    persist(
      subscribeWithSelector(
        immer<AppStore>((set, get, api) => ({
          ...initialState,

          // Combine all slice actions
          ...createUISlice(set, get, api),
          ...createCodeSlice(set, get, api),
          ...createAISlice(set, get, api),
          ...createOutputSlice(set, get, api),
          ...createUserSlice(set, get, api),
          ...createSessionSlice(set, get, api),
        }))
      ),
      {
        name: 'vhdl-ai-ide-store',
        version: 1,
        partialize: (state) => ({
          // Only persist user preferences and some UI state
          user: {
            preferences: state.user.preferences,
            sessionId: state.user.sessionId,
          },
          ui: {
            theme: state.ui.theme,
            sidebarOpen: state.ui.sidebarOpen,
          },
          ai: {
            selectedModel: state.ai.selectedModel,
            lastUsedModels: state.ai.lastUsedModels,
          },
          code: {
            autoSaveEnabled: state.code.autoSaveEnabled,
          },
          output: {
            displayConfig: state.output.displayConfig,
          },
        }),
        merge: (persistedState: any, currentState: AppState) => ({
          ...currentState,
          ...persistedState,
          // Ensure we don't persist temporary state
          ui: {
            ...currentState.ui,
            ...persistedState.ui,
            isLoading: false,
            notifications: [],
          },
          session: {
            ...currentState.session,
            id: crypto.randomUUID(),
            createdAt: new Date(),
            lastActivity: new Date(),
            isActive: true,
            connectionStatus: 'connected',
            errors: [],
          },
        }),
      }
    ),
    {
      name: 'vhdl-ai-ide-store',
    }
  )
);

// Selector hooks for better performance
export const useUIState = () => useAppStore((state) => state.ui);
export const useCodeState = () => useAppStore((state) => state.code);
export const useAIState = () => useAppStore((state) => state.ai);
export const useOutputState = () => useAppStore((state) => state.output);
export const useUserState = () => useAppStore((state) => state.user);
export const useSessionState = () => useAppStore((state) => state.session);

// Action hooks
export const useUIActions = () => useAppStore((state) => ({
  setActiveTab: state.setActiveTab,
  setLoading: state.setLoading,
  toggleSidebar: state.toggleSidebar,
  toggleSettings: state.toggleSettings,
  toggleHistoryPanel: state.toggleHistoryPanel,
  setTheme: state.setTheme,
  addNotification: state.addNotification,
  removeNotification: state.removeNotification,
}));

export const useCodeActions = () => useAppStore((state) => ({
  updateTabContent: state.updateTabContent,
  setSelection: state.setSelection,
  addHistoryEntry: state.addHistoryEntry,
  restoreFromHistory: state.restoreFromHistory,
  markSaved: state.markSaved,
}));

export const useAIActions = () => useAppStore((state) => ({
  setAvailableModels: state.setAvailableModels,
  setSelectedModel: state.setSelectedModel,
  addOperation: state.addOperation,
  updateOperation: state.updateOperation,
  updateProviderStatus: state.updateProviderStatus,
}));

export const useOutputActions = () => useAppStore((state) => ({
  addOutput: state.addOutput,
  clearOutputs: state.clearOutputs,
  setOutputFilter: state.setOutputFilter,
  setSearchQuery: state.setSearchQuery,
  updateDisplayConfig: state.updateDisplayConfig,
}));

export const useUserActions = () => useAppStore((state) => ({
  updatePreferences: state.updatePreferences,
  setAuthenticated: state.setAuthenticated,
  updateLastActivity: state.updateLastActivity,
}));

export const useSessionActions = () => useAppStore((state) => ({
  initializeSession: state.initializeSession,
  setConnectionStatus: state.setConnectionStatus,
  addError: state.addError,
  clearErrors: state.clearErrors,
}));