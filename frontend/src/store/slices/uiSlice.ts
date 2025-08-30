/**
 * UI state slice for Zustand store
 */

import { StateCreator } from 'zustand';
import { AppStore, UIState, Notification } from '../../types/state';
import { EditorTab } from '../../types/editor';

export interface UISlice {
  ui: UIState;
  setActiveTab: (tab: EditorTab) => void;
  setLoading: (loading: boolean, message?: string) => void;
  toggleSidebar: () => void;
  toggleSettings: () => void;
  toggleHistoryPanel: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  setLayout: (layout: 'desktop' | 'tablet' | 'mobile') => void;
  setModificationModalOpen: (open: boolean) => void;
}

export const createUISlice: StateCreator<
  AppStore,
  [['zustand/immer', never]],
  [],
  UISlice
> = (set, get) => ({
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

  setActiveTab: (tab: EditorTab) =>
    set((state) => {
      state.ui.activeTab = tab;
      // Update last activity when switching tabs
      state.user.lastActivity = new Date();
    }),

  setLoading: (loading: boolean, message?: string) =>
    set((state) => {
      state.ui.isLoading = loading;
      state.ui.loadingMessage = message;
    }),

  toggleSidebar: () =>
    set((state) => {
      state.ui.sidebarOpen = !state.ui.sidebarOpen;
    }),

  toggleSettings: () =>
    set((state) => {
      state.ui.settingsOpen = !state.ui.settingsOpen;
    }),

  toggleHistoryPanel: () =>
    set((state) => {
      state.ui.historyPanelOpen = !state.ui.historyPanelOpen;
    }),

  setTheme: (theme: 'light' | 'dark') =>
    set((state) => {
      state.ui.theme = theme;
      // Also update user preferences
      state.user.preferences.editorTheme = theme === 'dark' ? 'vs-dark' : 'vs-light';
    }),

  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) =>
    set((state) => {
      const newNotification: Notification = {
        ...notification,
        id: crypto.randomUUID(),
        timestamp: new Date(),
      };
      
      state.ui.notifications.push(newNotification);
      
      // Auto-remove notification after duration (if specified)
      if (notification.duration && !notification.persistent) {
        setTimeout(() => {
          const currentState = get();
          const updatedNotifications = currentState.ui.notifications.filter(
            (n) => n.id !== newNotification.id
          );
          set((state) => {
            state.ui.notifications = updatedNotifications;
          });
        }, notification.duration);
      }
    }),

  removeNotification: (id: string) =>
    set((state) => {
      state.ui.notifications = state.ui.notifications.filter((n) => n.id !== id);
    }),

  setLayout: (layout: 'desktop' | 'tablet' | 'mobile') =>
    set((state) => {
      state.ui.layout = layout;
    }),

  setModificationModalOpen: (open: boolean) =>
    set((state) => {
      state.ui.modificationModalOpen = open;
    }),
});