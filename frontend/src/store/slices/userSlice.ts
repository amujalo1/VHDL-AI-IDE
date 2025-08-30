/**
 * User state slice for Zustand store
 */

import { StateCreator } from 'zustand';
import { AppStore, UserState } from '../../types/state';
import { UserPreferences } from '../../types/components';

export interface UserSlice {
  user: UserState;
  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  setAuthenticated: (authenticated: boolean, userId?: string) => void;
  updateLastActivity: () => void;
  resetUserState: () => void;
  exportPreferences: () => string;
  importPreferences: (preferencesJson: string) => boolean;
}

export const createUserSlice: StateCreator<
  AppStore,
  [['zustand/immer', never]],
  [],
  UserSlice
> = (set, get) => ({
  user: {
    preferences: {
      defaultModel: '',
      editorTheme: 'vs-dark',
      fontSize: 14,
      autoSave: true,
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

  updatePreferences: (preferences: Partial<UserPreferences>) =>
    set((state) => {
      state.user.preferences = {
        ...state.user.preferences,
        ...preferences,
      };
      
      state.user.lastActivity = new Date();
      
      // Apply theme changes immediately
      if (preferences.editorTheme) {
        state.ui.theme = preferences.editorTheme.includes('dark') ? 'dark' : 'light';
      }
      
      // Apply auto-save setting to code state
      if (preferences.autoSave !== undefined) {
        state.code.autoSaveEnabled = preferences.autoSave;
      }
      
      // Update output display config if notification preferences changed
      if (preferences.notifications) {
        // This could trigger UI updates for notification positioning
      }
    }),

  setAuthenticated: (authenticated: boolean, userId?: string) =>
    set((state) => {
      state.user.isAuthenticated = authenticated;
      if (userId) {
        state.user.userId = userId;
      } else if (!authenticated) {
        delete state.user.userId;
      }
      state.user.lastActivity = new Date();
    }),

  updateLastActivity: () =>
    set((state) => {
      state.user.lastActivity = new Date();
      state.session.lastActivity = new Date();
    }),

  resetUserState: () =>
    set((state) => {
      state.user = {
        preferences: {
          defaultModel: '',
          editorTheme: 'vs-dark',
          fontSize: 14,
          autoSave: true,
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
        sessionId: crypto.randomUUID(),
        isAuthenticated: false,
        lastActivity: new Date(),
      };
    }),

  exportPreferences: () => {
    const state = get();
    return JSON.stringify(state.user.preferences, null, 2);
  },

  importPreferences: (preferencesJson: string) => {
    try {
      const preferences = JSON.parse(preferencesJson) as UserPreferences;
      
      // Validate the preferences object
      if (typeof preferences !== 'object' || preferences === null) {
        return false;
      }
      
      // Basic validation of required fields
      const requiredFields = ['editorTheme', 'fontSize', 'autoSave'];
      for (const field of requiredFields) {
        if (!(field in preferences)) {
          return false;
        }
      }
      
      set((state) => {
        state.user.preferences = {
          ...state.user.preferences,
          ...preferences,
        };
        state.user.lastActivity = new Date();
      });
      
      return true;
    } catch (error) {
      console.error('Failed to import preferences:', error);
      return false;
    }
  },
});