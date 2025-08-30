/**
 * Auto-save Hook
 * Provides automatic saving functionality for React components
 */

import { useEffect, useCallback, useRef, useState } from 'react';
import { useAppStore } from '../store';
import { sessionManager } from '../utils/sessionManager';

export interface AutoSaveOptions {
  enabled?: boolean;
  interval?: number; // milliseconds
  saveOnChange?: boolean;
  saveOnBlur?: boolean;
  debounceDelay?: number;
  onSave?: (success: boolean, error?: string) => void;
  onError?: (error: string) => void;
}

export interface AutoSaveStatus {
  isEnabled: boolean;
  lastSaveTime: number | null;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  error: string | null;
}

export const useAutoSave = (options: AutoSaveOptions = {}) => {
  const {
    enabled = true,
    interval = 30000, // 30 seconds
    saveOnChange = true,
    saveOnBlur = true,
    debounceDelay = 2000, // 2 seconds
    onSave,
    onError,
  } = options;

  // Store state
  const appState = useAppStore();
  const { code, user, ai, output } = appState;

  // Local state
  const [status, setStatus] = useState<AutoSaveStatus>({
    isEnabled: enabled,
    lastSaveTime: null,
    isSaving: false,
    hasUnsavedChanges: false,
    error: null,
  });

  // Refs for timers and tracking
  const autoSaveTimer = useRef<NodeJS.Timeout>();
  const debounceTimer = useRef<NodeJS.Timeout>();
  const lastSaveData = useRef<string>('');
  const saveInProgress = useRef<boolean>(false);

  // Generate a hash of the current state for change detection
  const generateStateHash = useCallback(() => {
    const stateToSave = {
      code: {
        tabs: code.tabs.map(tab => ({ id: tab.id, content: tab.content })),
      },
      user: {
        preferences: user.preferences,
      },
      ai: {
        selectedModel: ai.selectedModel,
        operations: ai.operations.slice(-10), // Only keep recent operations
      },
      output: {
        entries: output.entries.slice(-20), // Only keep recent entries
      },
    };
    return JSON.stringify(stateToSave);
  }, [code.tabs, user.preferences, ai.selectedModel, ai.operations, output.entries]);

  // Perform the actual save operation
  const performSave = useCallback(async () => {
    if (saveInProgress.current) return;

    try {
      saveInProgress.current = true;
      setStatus(prev => ({ ...prev, isSaving: true, error: null }));

      // Save to session manager
      sessionManager.saveSession({
        code,
        user,
        ai,
        output,
      });

      const now = Date.now();
      setStatus(prev => ({
        ...prev,
        isSaving: false,
        lastSaveTime: now,
        hasUnsavedChanges: false,
        error: null,
      }));

      lastSaveData.current = generateStateHash();
      onSave?.(true);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setStatus(prev => ({
        ...prev,
        isSaving: false,
        error: errorMessage,
      }));
      onError?.(errorMessage);
      onSave?.(false, errorMessage);
    } finally {
      saveInProgress.current = false;
    }
  }, [code, user, ai, output, generateStateHash, onSave, onError]);

  // Debounced save function
  const debouncedSave = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      performSave();
    }, debounceDelay);
  }, [performSave, debounceDelay]);

  // Manual save function
  const manualSave = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    performSave();
  }, [performSave]);

  // Check for changes and trigger save if needed
  const checkForChanges = useCallback(() => {
    const currentStateHash = generateStateHash();
    const hasChanges = currentStateHash !== lastSaveData.current;

    setStatus(prev => ({
      ...prev,
      hasUnsavedChanges: hasChanges,
    }));

    if (hasChanges && saveOnChange && enabled) {
      sessionManager.markPendingChanges();
      debouncedSave();
    }
  }, [generateStateHash, saveOnChange, enabled, debouncedSave]);

  // Set up auto-save timer
  useEffect(() => {
    if (!enabled) return;

    autoSaveTimer.current = setInterval(() => {
      if (status.hasUnsavedChanges && !status.isSaving) {
        performSave();
      }
    }, interval);

    return () => {
      if (autoSaveTimer.current) {
        clearInterval(autoSaveTimer.current);
      }
    };
  }, [enabled, interval, status.hasUnsavedChanges, status.isSaving, performSave]);

  // Watch for state changes
  useEffect(() => {
    checkForChanges();
  }, [checkForChanges]);

  // Set up event listeners for save on blur
  useEffect(() => {
    if (!saveOnBlur || !enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden && status.hasUnsavedChanges) {
        manualSave();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (status.hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        manualSave();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [saveOnBlur, enabled, status.hasUnsavedChanges, manualSave]);

  // Listen for custom auto-save events from session manager
  useEffect(() => {
    const handleAutoSaveRequest = () => {
      if (status.hasUnsavedChanges) {
        manualSave();
      }
    };

    window.addEventListener('auto-save-requested', handleAutoSaveRequest);
    return () => {
      window.removeEventListener('auto-save-requested', handleAutoSaveRequest);
    };
  }, [status.hasUnsavedChanges, manualSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimer.current) {
        clearInterval(autoSaveTimer.current);
      }
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  // Enable/disable auto-save
  const setEnabled = useCallback((newEnabled: boolean) => {
    setStatus(prev => ({ ...prev, isEnabled: newEnabled }));
  }, []);

  // Force save
  const forceSave = useCallback(() => {
    manualSave();
  }, [manualSave]);

  return {
    status,
    manualSave,
    forceSave,
    setEnabled,
  };
};

// Hook for auto-save status display
export const useAutoSaveStatus = () => {
  const [saveStatus, setSaveStatus] = useState<{
    lastSave: Date | null;
    status: 'idle' | 'saving' | 'saved' | 'error';
    message: string;
  }>({
    lastSave: null,
    status: 'idle',
    message: '',
  });

  useEffect(() => {
    const handleSaveEvent = (event: CustomEvent) => {
      const { status, error, timestamp } = event.detail;
      
      setSaveStatus({
        lastSave: new Date(timestamp),
        status: status === 'success' ? 'saved' : 'error',
        message: status === 'success' ? 'All changes saved' : `Save failed: ${error}`,
      });

      // Reset status after a delay
      setTimeout(() => {
        setSaveStatus(prev => ({ ...prev, status: 'idle', message: '' }));
      }, 3000);
    };

    window.addEventListener('session-save', handleSaveEvent as EventListener);
    return () => {
      window.removeEventListener('session-save', handleSaveEvent as EventListener);
    };
  }, []);

  return saveStatus;
};