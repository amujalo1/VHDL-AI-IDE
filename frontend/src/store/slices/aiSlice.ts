/**
 * AI state slice for Zustand store
 */

import { StateCreator } from 'zustand';
import { AppStore, AIState, ProviderStatus } from '../../types/state';
import { AIModel, AIOperation } from '../../types/ai';

export interface AISlice {
  ai: AIState;
  setAvailableModels: (models: AIModel[]) => void;
  setSelectedModel: (modelId: string) => void;
  addOperation: (operation: Omit<AIOperation, 'id' | 'timestamp'>) => void;
  updateOperation: (id: string, updates: Partial<AIOperation>) => void;
  updateProviderStatus: (providerId: string, status: Partial<ProviderStatus>) => void;
  getSelectedModel: () => AIModel | undefined;
  getAvailableModels: () => AIModel[];
  getOperationHistory: () => AIOperation[];
  clearOperationHistory: () => void;
  addToRecentModels: (modelId: string) => void;
}

export const createAISlice: StateCreator<
  AppStore,
  [['zustand/immer', never]],
  [],
  AISlice
> = (set, get) => ({
  ai: {
    availableModels: [],
    selectedModel: '',
    operations: [],
    providers: {},
    lastUsedModels: [],
  },

  setAvailableModels: (models: AIModel[]) =>
    set((state) => {
      state.ai.availableModels = models;
      
      // If no model is selected and models are available, select the first available one
      if (!state.ai.selectedModel && models.length > 0) {
        const availableModel = models.find((m) => m.isAvailable);
        if (availableModel) {
          state.ai.selectedModel = availableModel.id;
        }
      }
      
      // Update provider statuses based on model availability
      models.forEach((model) => {
        if (!state.ai.providers[model.provider]) {
          state.ai.providers[model.provider] = {
            id: model.provider,
            name: model.provider,
            isHealthy: model.isAvailable,
            lastChecked: new Date(),
            errorCount: 0,
          };
        } else {
          state.ai.providers[model.provider].isHealthy = model.isAvailable;
          state.ai.providers[model.provider].lastChecked = new Date();
        }
      });
    }),

  setSelectedModel: (modelId: string) =>
    set((state) => {
      const model = state.ai.availableModels.find((m) => m.id === modelId);
      if (model && model.isAvailable) {
        state.ai.selectedModel = modelId;
        
        // Add to recent models
        const recentModels = state.ai.lastUsedModels.filter((id) => id !== modelId);
        recentModels.unshift(modelId);
        state.ai.lastUsedModels = recentModels.slice(0, 5); // Keep only last 5
        
        // Update user preferences
        state.user.preferences.defaultModel = modelId;
        state.user.lastActivity = new Date();
      }
    }),

  addOperation: (operation: Omit<AIOperation, 'id' | 'timestamp'>) =>
    set((state) => {
      const newOperation: AIOperation = {
        ...operation,
        id: crypto.randomUUID(),
        timestamp: new Date(),
      };
      
      state.ai.operations.unshift(newOperation);
      state.ai.currentOperation = newOperation;
      
      // Keep only last 100 operations
      if (state.ai.operations.length > 100) {
        state.ai.operations = state.ai.operations.slice(0, 100);
      }
      
      state.user.lastActivity = new Date();
    }),

  updateOperation: (id: string, updates: Partial<AIOperation>) =>
    set((state) => {
      const operation = state.ai.operations.find((op) => op.id === id);
      if (operation) {
        Object.assign(operation, updates);
        
        // Update current operation if it's the one being updated
        if (state.ai.currentOperation?.id === id) {
          state.ai.currentOperation = operation;
        }
        
        // Update provider status based on operation result
        if (updates.status === 'completed' && operation.model) {
          const model = state.ai.availableModels.find((m) => m.id === operation.model);
          if (model && state.ai.providers[model.provider]) {
            state.ai.providers[model.provider].responseTime = updates.duration;
            state.ai.providers[model.provider].lastChecked = new Date();
          }
        } else if (updates.status === 'failed' && operation.model) {
          const model = state.ai.availableModels.find((m) => m.id === operation.model);
          if (model && state.ai.providers[model.provider]) {
            state.ai.providers[model.provider].errorCount += 1;
            state.ai.providers[model.provider].lastChecked = new Date();
          }
        }
      }
    }),

  updateProviderStatus: (providerId: string, status: Partial<ProviderStatus>) =>
    set((state) => {
      if (state.ai.providers[providerId]) {
        Object.assign(state.ai.providers[providerId], status);
      } else {
        state.ai.providers[providerId] = {
          id: providerId,
          name: providerId,
          isHealthy: true,
          lastChecked: new Date(),
          errorCount: 0,
          ...status,
        };
      }
    }),

  getSelectedModel: () => {
    const state = get();
    return state.ai.availableModels.find((m) => m.id === state.ai.selectedModel);
  },

  getAvailableModels: () => {
    const state = get();
    return state.ai.availableModels.filter((m) => m.isAvailable);
  },

  getOperationHistory: () => {
    const state = get();
    return state.ai.operations;
  },

  clearOperationHistory: () =>
    set((state) => {
      state.ai.operations = [];
      state.ai.currentOperation = undefined;
    }),

  addToRecentModels: (modelId: string) =>
    set((state) => {
      const recentModels = state.ai.lastUsedModels.filter((id) => id !== modelId);
      recentModels.unshift(modelId);
      state.ai.lastUsedModels = recentModels.slice(0, 5);
    }),
});