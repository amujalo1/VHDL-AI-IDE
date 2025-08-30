/**
 * State management interfaces for application data
 */

import { AIModel, AIOperation } from './ai';
import { EditorTab, EditorSelection, EditorTabInfo, CodeHistoryEntry } from './editor';
import { OutputEntry, OutputFilter, OutputDisplayConfig } from './output';
import { UserPreferences } from './components';
import { UIError, AppError } from './error';

// Main Application State
export interface AppState {
  // UI State
  ui: UIState;
  
  // Code State
  code: CodeState;
  
  // AI State
  ai: AIState;
  
  // Output State
  output: OutputState;
  
  // User State
  user: UserState;
  
  // Session State
  session: SessionState;
}

// UI State Slice
export interface UIState {
  activeTab: EditorTab;
  isLoading: boolean;
  loadingMessage?: string;
  sidebarOpen: boolean;
  settingsOpen: boolean;
  historyPanelOpen: boolean;
  modificationModalOpen: boolean;
  theme: 'light' | 'dark';
  layout: 'desktop' | 'tablet' | 'mobile';
  notifications: Notification[];
}

// Code State Slice
export interface CodeState {
  tabs: EditorTabInfo[];
  currentSelection: EditorSelection | null;
  hasUnsavedChanges: boolean;
  lastSaved?: Date;
  history: CodeHistoryEntry[];
  autoSaveEnabled: boolean;
}

// AI State Slice
export interface AIState {
  availableModels: AIModel[];
  selectedModel: string;
  operations: AIOperation[];
  currentOperation?: AIOperation;
  providers: Record<string, ProviderStatus>;
  lastUsedModels: string[];
}

// Output State Slice
export interface OutputState {
  entries: OutputEntry[];
  filter: OutputFilter;
  displayConfig: OutputDisplayConfig;
  isAutoScrollEnabled: boolean;
  searchQuery: string;
}

// User State Slice
export interface UserState {
  preferences: UserPreferences;
  sessionId: string;
  userId?: string;
  isAuthenticated: boolean;
  lastActivity: Date;
}

// Session State Slice
export interface SessionState {
  id: string;
  createdAt: Date;
  lastActivity: Date;
  isActive: boolean;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  errors: UIError[];
}

// Provider Status
export interface ProviderStatus {
  id: string;
  name: string;
  isHealthy: boolean;
  lastChecked: Date;
  responseTime?: number;
  errorCount: number;
}

// Notification State
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  duration?: number;
  persistent?: boolean;
  actions?: NotificationAction[];
}

export interface NotificationAction {
  label: string;
  action: () => void;
  style?: 'primary' | 'secondary';
}

// State Actions (for Zustand)
export interface AppStateActions {
  // UI Actions
  setActiveTab: (tab: EditorTab) => void;
  setLoading: (loading: boolean, message?: string) => void;
  toggleSidebar: () => void;
  toggleSettings: () => void;
  toggleHistoryPanel: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  
  // Code Actions
  updateTabContent: (tab: EditorTab, content: string) => void;
  setSelection: (selection: EditorSelection | null) => void;
  addHistoryEntry: (entry: Omit<CodeHistoryEntry, 'id' | 'timestamp'>) => void;
  restoreFromHistory: (entry: CodeHistoryEntry) => void;
  markSaved: () => void;
  
  // AI Actions
  setAvailableModels: (models: AIModel[]) => void;
  setSelectedModel: (modelId: string) => void;
  addOperation: (operation: Omit<AIOperation, 'id' | 'timestamp'>) => void;
  updateOperation: (id: string, updates: Partial<AIOperation>) => void;
  updateProviderStatus: (providerId: string, status: Partial<ProviderStatus>) => void;
  
  // Output Actions
  addOutput: (output: Omit<OutputEntry, 'id' | 'timestamp'>) => void;
  clearOutputs: () => void;
  setOutputFilter: (filter: Partial<OutputFilter>) => void;
  setSearchQuery: (query: string) => void;
  updateDisplayConfig: (config: Partial<OutputDisplayConfig>) => void;
  
  // User Actions
  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  setAuthenticated: (authenticated: boolean, userId?: string) => void;
  updateLastActivity: () => void;
  
  // Session Actions
  initializeSession: (sessionId: string) => void;
  setConnectionStatus: (status: 'connected' | 'disconnected' | 'reconnecting') => void;
  addError: (error: AppError) => void;
  clearErrors: () => void;
}

// Combined Store Type
export type AppStore = AppState & AppStateActions;

// Selector Types for React Query
export interface QueryState<T> {
  data?: T;
  error?: AppError;
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  refetch: () => void;
}

// Mutation State for React Query
export interface MutationState<T, V> {
  mutate: (variables: V) => void;
  data?: T;
  error?: AppError;
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  reset: () => void;
}

// Persisted State Configuration
export interface PersistedStateConfig {
  name: string;
  version: number;
  partialize?: (state: AppState) => Partial<AppState>;
  merge?: (persistedState: any, currentState: AppState) => AppState;
  skipHydration?: boolean;
}

// Note: OutputFilter and OutputDisplayConfig are already imported at the top of the file