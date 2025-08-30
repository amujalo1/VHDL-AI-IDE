/**
 * React Query hooks for AI models
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { getModels, getProviderHealth } from '../services';
import { queryKeys, handleQueryError } from '../queryClient';
import { ModelsResponse, HealthResponse } from '../services';
import { AIModel } from '../../types/ai';
import { useAppStore } from '../../store';

/**
 * Hook to fetch available AI models
 */
export const useModels = (): UseQueryResult<ModelsResponse, Error> => {
  const { setAvailableModels, updateProviderStatus } = useAppStore();
  
  return useQuery({
    queryKey: queryKeys.models,
    queryFn: getModels,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    refetchOnWindowFocus: true,
    onSuccess: (data) => {
      if (data.success && data.data) {
        // Update store with available models
        setAvailableModels(data.data);
        
        // Update provider statuses
        data.data.forEach((model: AIModel) => {
          updateProviderStatus(model.provider, {
            isHealthy: model.isAvailable,
            lastChecked: new Date(),
          });
        });
      }
    },
    onError: (error) => {
      const appError = handleQueryError(error);
      console.error('Failed to fetch models:', appError);
      
      // Update store with error
      useAppStore.getState().addError(appError);
    },
  });
};

/**
 * Hook to check provider health
 */
export const useProviderHealth = (
  provider: string,
  enabled: boolean = true
): UseQueryResult<HealthResponse, Error> => {
  const { updateProviderStatus } = useAppStore();
  
  return useQuery({
    queryKey: queryKeys.providerHealth(provider),
    queryFn: () => getProviderHealth(provider),
    enabled,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 3 * 60 * 1000, // 3 minutes
    refetchInterval: 2 * 60 * 1000, // Check every 2 minutes
    retry: 2,
    onSuccess: (data) => {
      updateProviderStatus(provider, {
        isHealthy: data.success,
        lastChecked: new Date(),
        responseTime: data.data?.responseTime,
      });
    },
    onError: (error) => {
      const appError = handleQueryError(error);
      console.error(`Provider ${provider} health check failed:`, appError);
      
      updateProviderStatus(provider, {
        isHealthy: false,
        lastChecked: new Date(),
        errorCount: useAppStore.getState().ai.providers[provider]?.errorCount + 1 || 1,
      });
    },
  });
};

/**
 * Hook to get a specific model by ID
 */
export const useModel = (modelId: string): AIModel | undefined => {
  const { data: modelsResponse } = useModels();
  
  if (!modelsResponse?.success || !modelsResponse.data) {
    return undefined;
  }
  
  return modelsResponse.data.find((model: AIModel) => model.id === modelId);
};

/**
 * Hook to get available models (filtered)
 */
export const useAvailableModels = (): AIModel[] => {
  const { data: modelsResponse } = useModels();
  
  if (!modelsResponse?.success || !modelsResponse.data) {
    return [];
  }
  
  return modelsResponse.data.filter((model: AIModel) => model.isAvailable);
};