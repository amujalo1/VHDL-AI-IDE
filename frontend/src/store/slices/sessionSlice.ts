/**
 * Session state slice for Zustand store
 */

import { StateCreator } from 'zustand';
import { AppStore, SessionState } from '../../types/state';
import { UIError } from '../../types/error';

export interface SessionSlice {
  session: SessionState;
  initializeSession: (sessionId: string) => void;
  setConnectionStatus: (status: 'connected' | 'disconnected' | 'reconnecting') => void;
  addError: (error: UIError) => void;
  clearErrors: () => void;
  removeError: (id: string) => void;
  getSessionDuration: () => number;
  isSessionActive: () => boolean;
  renewSession: () => void;
}

export const createSessionSlice: StateCreator<
  AppStore,
  [['zustand/immer', never]],
  [],
  SessionSlice
> = (set, get) => ({
  session: {
    id: '',
    createdAt: new Date(),
    lastActivity: new Date(),
    isActive: true,
    connectionStatus: 'connected',
    errors: [],
  },

  initializeSession: (sessionId: string) =>
    set((state) => {
      const now = new Date();
      state.session = {
        id: sessionId,
        createdAt: now,
        lastActivity: now,
        isActive: true,
        connectionStatus: 'connected',
        errors: [],
      };
      
      // Update user session ID as well
      state.user.sessionId = sessionId;
    }),

  setConnectionStatus: (status: 'connected' | 'disconnected' | 'reconnecting') =>
    set((state) => {
      state.session.connectionStatus = status;
      state.session.lastActivity = new Date();
      
      // Add notification for connection status changes
      if (status === 'disconnected') {
        state.ui.notifications.push({
          id: crypto.randomUUID(),
          type: 'warning',
          title: 'Connection Lost',
          message: 'Connection to the server has been lost. Attempting to reconnect...',
          timestamp: new Date(),
          persistent: true,
        });
      } else if (status === 'connected') {
        // Remove disconnection notifications
        state.ui.notifications = state.ui.notifications.filter(
          (n) => n.title !== 'Connection Lost'
        );
        
        state.ui.notifications.push({
          id: crypto.randomUUID(),
          type: 'success',
          title: 'Connected',
          message: 'Connection to the server has been restored.',
          timestamp: new Date(),
          duration: 3000,
        });
      }
    }),

  addError: (error: UIError) =>
    set((state) => {
      state.session.errors.unshift(error);
      
      // Keep only last 20 errors
      if (state.session.errors.length > 20) {
        state.session.errors = state.session.errors.slice(0, 20);
      }
      
      // Add error notification
      state.ui.notifications.push({
        id: crypto.randomUUID(),
        type: 'error',
        title: error.title || 'Error',
        message: error.message,
        timestamp: new Date(),
        duration: error.severity === 'critical' ? undefined : 8000,
        persistent: error.severity === 'critical',
        actions: error.actions?.map((action) => ({
          label: action.label,
          action: action.handler,
          style: action.style,
        })),
      });
      
      state.session.lastActivity = new Date();
    }),

  clearErrors: () =>
    set((state) => {
      state.session.errors = [];
    }),

  removeError: (id: string) =>
    set((state) => {
      state.session.errors = state.session.errors.filter((error) => error.id !== id);
    }),

  getSessionDuration: () => {
    const state = get();
    const now = new Date();
    return now.getTime() - state.session.createdAt.getTime();
  },

  isSessionActive: () => {
    const state = get();
    const now = new Date();
    const timeSinceLastActivity = now.getTime() - state.session.lastActivity.getTime();
    
    // Consider session inactive after 30 minutes of inactivity
    const INACTIVE_THRESHOLD = 30 * 60 * 1000; // 30 minutes in milliseconds
    
    return timeSinceLastActivity < INACTIVE_THRESHOLD && state.session.isActive;
  },

  renewSession: () =>
    set((state) => {
      state.session.id = crypto.randomUUID();
      state.session.createdAt = new Date();
      state.session.lastActivity = new Date();
      state.session.isActive = true;
      state.session.connectionStatus = 'connected';
      state.session.errors = [];
      
      // Update user session ID
      state.user.sessionId = state.session.id;
      
      // Add notification
      state.ui.notifications.push({
        id: crypto.randomUUID(),
        type: 'info',
        title: 'Session Renewed',
        message: 'Your session has been renewed.',
        timestamp: new Date(),
        duration: 3000,
      });
    }),
});