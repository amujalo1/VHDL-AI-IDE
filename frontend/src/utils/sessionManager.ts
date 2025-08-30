/**
 * Session Management System
 * Handles user sessions, persistence, and automatic saving
 */

import { sessionCache, codeHistoryCache } from './cache';
import { AppState } from '../types/state';

// Session data interface
export interface SessionData {
  id: string;
  createdAt: Date;
  lastActivity: Date;
  codeContent: {
    design: string;
    testbench: string;
  };
  userPreferences: any;
  aiHistory: any[];
  outputHistory: any[];
  version: string;
}

// Auto-save configuration
export interface AutoSaveConfig {
  enabled: boolean;
  interval: number; // milliseconds
  maxHistoryEntries: number;
  saveOnChange: boolean;
  saveOnBlur: boolean;
}

export class SessionManager {
  private currentSessionId: string = '';
  private autoSaveTimer?: NodeJS.Timeout;
  private config: AutoSaveConfig;
  private lastSaveTime: number = 0;
  private pendingChanges: boolean = false;

  constructor(config: AutoSaveConfig = {
    enabled: true,
    interval: 30000, // 30 seconds
    maxHistoryEntries: 50,
    saveOnChange: true,
    saveOnBlur: true,
  }) {
    this.config = config;
    this.initializeSession();
    this.setupEventListeners();
  }

  // Initialize a new session or restore existing one
  initializeSession(): string {
    // Try to restore from URL or generate new
    const urlParams = new URLSearchParams(window.location.search);
    const sessionIdFromUrl = urlParams.get('session');
    
    if (sessionIdFromUrl && this.isValidSession(sessionIdFromUrl)) {
      this.currentSessionId = sessionIdFromUrl;
      this.restoreSession(sessionIdFromUrl);
    } else {
      this.currentSessionId = this.generateSessionId();
      this.createNewSession();
    }

    if (this.config.enabled) {
      this.startAutoSave();
    }

    return this.currentSessionId;
  }

  // Generate a unique session ID
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Check if a session ID is valid and exists
  private isValidSession(sessionId: string): boolean {
    return sessionCache.has(sessionId);
  }

  // Create a new session
  private createNewSession(): void {
    const sessionData: SessionData = {
      id: this.currentSessionId,
      createdAt: new Date(),
      lastActivity: new Date(),
      codeContent: {
        design: '',
        testbench: '',
      },
      userPreferences: {},
      aiHistory: [],
      outputHistory: [],
      version: '1.0.0',
    };

    sessionCache.set(this.currentSessionId, sessionData);
    this.updateUrlWithSession();
  }

  // Restore an existing session
  private restoreSession(sessionId: string): SessionData | null {
    const sessionData = sessionCache.get(sessionId);
    if (sessionData) {
      sessionData.lastActivity = new Date();
      sessionCache.set(sessionId, sessionData);
      return sessionData;
    }
    return null;
  }

  // Save current application state to session
  saveSession(appState: Partial<AppState>): void {
    const existingSession = sessionCache.get(this.currentSessionId) || this.createDefaultSessionData();
    
    const updatedSession: SessionData = {
      ...existingSession,
      lastActivity: new Date(),
      codeContent: {
        design: appState.code?.tabs.find(tab => tab.id === 'design')?.content || '',
        testbench: appState.code?.tabs.find(tab => tab.id === 'testbench')?.content || '',
      },
      userPreferences: appState.user?.preferences || {},
      aiHistory: appState.ai?.operations || [],
      outputHistory: appState.output?.entries || [],
    };

    sessionCache.set(this.currentSessionId, updatedSession);
    this.addToHistory(updatedSession);
    this.lastSaveTime = Date.now();
    this.pendingChanges = false;

    // Emit save event for UI feedback
    this.emitSaveEvent('success');
  }

  // Load session data
  loadSession(): SessionData | null {
    return sessionCache.get(this.currentSessionId);
  }

  // Mark that changes are pending
  markPendingChanges(): void {
    this.pendingChanges = true;
  }

  // Check if there are pending changes
  hasPendingChanges(): boolean {
    return this.pendingChanges;
  }

  // Get current session ID
  getCurrentSessionId(): string {
    return this.currentSessionId;
  }

  // Get session statistics
  getSessionStats(): {
    sessionId: string;
    createdAt: Date;
    lastActivity: Date;
    lastSaveTime: number;
    hasPendingChanges: boolean;
    autoSaveEnabled: boolean;
  } {
    const session = this.loadSession();
    return {
      sessionId: this.currentSessionId,
      createdAt: session?.createdAt || new Date(),
      lastActivity: session?.lastActivity || new Date(),
      lastSaveTime: this.lastSaveTime,
      hasPendingChanges: this.pendingChanges,
      autoSaveEnabled: this.config.enabled,
    };
  }

  // Start auto-save timer
  private startAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
    }

    this.autoSaveTimer = setInterval(() => {
      if (this.pendingChanges) {
        this.triggerAutoSave();
      }
    }, this.config.interval);
  }

  // Stop auto-save timer
  stopAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = undefined;
    }
  }

  // Trigger auto-save
  private triggerAutoSave(): void {
    // Get current app state from store (this would be injected in real usage)
    const event = new CustomEvent('auto-save-requested', {
      detail: { sessionId: this.currentSessionId }
    });
    window.dispatchEvent(event);
  }

  // Add session to history
  private addToHistory(sessionData: SessionData): void {
    const historyKey = `history_${this.currentSessionId}_${Date.now()}`;
    codeHistoryCache.set(historyKey, {
      sessionId: sessionData.id,
      timestamp: new Date(),
      codeContent: sessionData.codeContent,
      version: sessionData.version,
    });
  }

  // Get session history
  getSessionHistory(): any[] {
    const cache = codeHistoryCache;
    if (!cache) return [];

    const historyKeys = cache.keys().filter(key => key.startsWith(`history_${this.currentSessionId}`));
    return historyKeys
      .map(key => cache.get(key))
      .filter(Boolean)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, this.config.maxHistoryEntries);
  }

  // Restore from history
  restoreFromHistory(historyIndex: number): any | null {
    const history = this.getSessionHistory();
    return history[historyIndex] || null;
  }

  // Setup event listeners
  private setupEventListeners(): void {
    if (typeof window === 'undefined') return;

    // Save on page unload
    window.addEventListener('beforeunload', (e) => {
      if (this.pendingChanges) {
        this.triggerAutoSave();
        // Show warning for unsaved changes
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
      }
    });

    // Save on visibility change (tab switch, minimize)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.pendingChanges && this.config.saveOnBlur) {
        this.triggerAutoSave();
      }
    });

    // Save on window blur
    if (this.config.saveOnBlur) {
      window.addEventListener('blur', () => {
        if (this.pendingChanges) {
          this.triggerAutoSave();
        }
      });
    }
  }

  // Update URL with session ID
  private updateUrlWithSession(): void {
    if (typeof window === 'undefined') return;

    const url = new URL(window.location.href);
    url.searchParams.set('session', this.currentSessionId);
    window.history.replaceState({}, '', url.toString());
  }

  // Create default session data
  private createDefaultSessionData(): SessionData {
    return {
      id: this.currentSessionId,
      createdAt: new Date(),
      lastActivity: new Date(),
      codeContent: { design: '', testbench: '' },
      userPreferences: {},
      aiHistory: [],
      outputHistory: [],
      version: '1.0.0',
    };
  }

  // Emit save event
  private emitSaveEvent(status: 'success' | 'error', error?: string): void {
    const event = new CustomEvent('session-save', {
      detail: { status, error, sessionId: this.currentSessionId, timestamp: Date.now() }
    });
    window.dispatchEvent(event);
  }

  // Clean up resources
  destroy(): void {
    this.stopAutoSave();
    // Remove event listeners would go here if we stored references
  }
}

// Global session manager instance
export const sessionManager = new SessionManager();

// Utility functions
export const sessionUtils = {
  // Export session data
  exportSession: (sessionId?: string): string => {
    const id = sessionId || sessionManager.getCurrentSessionId();
    const sessionData = sessionCache.get(id);
    if (sessionData) {
      return JSON.stringify(sessionData, null, 2);
    }
    return '';
  },

  // Import session data
  importSession: (jsonData: string): boolean => {
    try {
      const sessionData: SessionData = JSON.parse(jsonData);
      if (sessionData.id && sessionData.version) {
        sessionCache.set(sessionData.id, sessionData);
        return true;
      }
    } catch (error) {
      console.error('Failed to import session:', error);
    }
    return false;
  },

  // Get session size
  getSessionSize: (sessionId?: string): number => {
    const id = sessionId || sessionManager.getCurrentSessionId();
    const sessionData = sessionCache.get(id);
    if (sessionData) {
      return JSON.stringify(sessionData).length;
    }
    return 0;
  },

  // Clear old sessions
  clearOldSessions: (maxAge: number = 7 * 24 * 60 * 60 * 1000): number => {
    const cache = sessionCache;
    if (!cache) return 0;

    const now = Date.now();
    let removedCount = 0;

    for (const key of cache.keys()) {
      const session = cache.get(key);
      if (session && session.lastActivity) {
        const age = now - new Date(session.lastActivity).getTime();
        if (age > maxAge) {
          cache.delete(key);
          removedCount++;
        }
      }
    }

    return removedCount;
  },
};