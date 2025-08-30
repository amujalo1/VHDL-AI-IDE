/**
 * Tests for the main Zustand store
 */

import { renderHook, act } from '@testing-library/react';
import { useAppStore } from '../index';

// Mock crypto.randomUUID for testing
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: () => 'test-uuid-' + Math.random().toString(36).substr(2, 9),
  },
});

describe('App Store', () => {
  beforeEach(() => {
    // Clear the store before each test
    useAppStore.getState().clearErrors();
    useAppStore.getState().clearOutputs();
  });

  describe('UI State', () => {
    it('should initialize with default UI state', () => {
      const { result } = renderHook(() => useAppStore());
      
      expect(result.current.ui.activeTab).toBe('design');
      expect(result.current.ui.isLoading).toBe(false);
      expect(result.current.ui.theme).toBe('light');
      expect(result.current.ui.sidebarOpen).toBe(true);
    });

    it('should update active tab', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.setActiveTab('testbench');
      });
      
      expect(result.current.ui.activeTab).toBe('testbench');
    });

    it('should toggle sidebar', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.toggleSidebar();
      });
      
      expect(result.current.ui.sidebarOpen).toBe(false);
    });

    it('should add and remove notifications', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.addNotification({
          type: 'success',
          title: 'Test',
          message: 'Test message',
        });
      });
      
      expect(result.current.ui.notifications).toHaveLength(1);
      expect(result.current.ui.notifications[0].title).toBe('Test');
      
      const notificationId = result.current.ui.notifications[0].id;
      
      act(() => {
        result.current.removeNotification(notificationId);
      });
      
      expect(result.current.ui.notifications).toHaveLength(0);
    });
  });

  describe('Code State', () => {
    it('should initialize with default code state', () => {
      const { result } = renderHook(() => useAppStore());
      
      expect(result.current.code.tabs).toHaveLength(2);
      expect(result.current.code.tabs[0].id).toBe('design');
      expect(result.current.code.tabs[1].id).toBe('testbench');
      expect(result.current.code.hasUnsavedChanges).toBe(false);
    });

    it('should update tab content', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.updateTabContent('design', 'entity test is\nend test;');
      });
      
      const designTab = result.current.code.tabs.find(t => t.id === 'design');
      expect(designTab?.content).toBe('entity test is\nend test;');
      expect(designTab?.isDirty).toBe(true);
      expect(result.current.code.hasUnsavedChanges).toBe(true);
    });

    it('should mark as saved', () => {
      const { result } = renderHook(() => useAppStore());
      
      // First make some changes
      act(() => {
        result.current.updateTabContent('design', 'entity test is\nend test;');
      });
      
      expect(result.current.code.hasUnsavedChanges).toBe(true);
      
      // Then mark as saved
      act(() => {
        result.current.markSaved();
      });
      
      expect(result.current.code.hasUnsavedChanges).toBe(false);
      expect(result.current.code.tabs[0].isDirty).toBe(false);
    });
  });

  describe('AI State', () => {
    it('should initialize with empty AI state', () => {
      const { result } = renderHook(() => useAppStore());
      
      expect(result.current.ai.availableModels).toHaveLength(0);
      expect(result.current.ai.selectedModel).toBe('');
      expect(result.current.ai.operations).toHaveLength(0);
    });

    it('should set available models', () => {
      const { result } = renderHook(() => useAppStore());
      
      const models = [
        { id: 'gpt-4', name: 'GPT-4', provider: 'openai', isAvailable: true },
        { id: 'claude-3', name: 'Claude 3', provider: 'anthropic', isAvailable: true },
      ];
      
      act(() => {
        result.current.setAvailableModels(models);
      });
      
      expect(result.current.ai.availableModels).toHaveLength(2);
      expect(result.current.ai.selectedModel).toBe('gpt-4'); // Should auto-select first available
    });

    it('should add AI operation', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.addOperation({
          type: 'generate',
          status: 'pending',
          model: 'gpt-4',
          prompt: 'Create a counter',
        });
      });
      
      expect(result.current.ai.operations).toHaveLength(1);
      expect(result.current.ai.operations[0].type).toBe('generate');
      expect(result.current.ai.currentOperation).toBeDefined();
    });
  });

  describe('Output State', () => {
    it('should initialize with empty output state', () => {
      const { result } = renderHook(() => useAppStore());
      
      expect(result.current.output.entries).toHaveLength(0);
      expect(result.current.output.searchQuery).toBe('');
    });

    it('should add output entry', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.addOutput({
          type: 'success',
          content: 'Code generated successfully',
          model: 'gpt-4',
        });
      });
      
      expect(result.current.output.entries).toHaveLength(1);
      expect(result.current.output.entries[0].type).toBe('success');
      expect(result.current.output.entries[0].content).toBe('Code generated successfully');
    });

    it('should clear outputs', () => {
      const { result } = renderHook(() => useAppStore());
      
      // Add some outputs first
      act(() => {
        result.current.addOutput({
          type: 'success',
          content: 'Test output',
        });
      });
      
      expect(result.current.output.entries).toHaveLength(1);
      
      act(() => {
        result.current.clearOutputs();
      });
      
      expect(result.current.output.entries).toHaveLength(0);
    });
  });

  describe('Session State', () => {
    it('should initialize session', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.initializeSession('test-session-123');
      });
      
      expect(result.current.session.id).toBe('test-session-123');
      expect(result.current.session.isActive).toBe(true);
      expect(result.current.session.connectionStatus).toBe('connected');
    });

    it('should update connection status', () => {
      const { result } = renderHook(() => useAppStore());
      
      act(() => {
        result.current.setConnectionStatus('disconnected');
      });
      
      expect(result.current.session.connectionStatus).toBe('disconnected');
      // Should also add a notification
      expect(result.current.ui.notifications.some(n => n.title === 'Connection Lost')).toBe(true);
    });
  });
});