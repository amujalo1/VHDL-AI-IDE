/**
 * React Query hooks for health checks and connectivity
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { getHealth, ping } from '../services';
import { queryKeys, handleQueryError } from '../queryClient';
import { HealthResponse } from '../services';
import { useAppStore } from '../../store';

/**
 * Hook for general health check
 */
export const useHealth = (): UseQueryResult<HealthResponse, Error> => {
  const { setConnectionStatus } = useAppStore();
  
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: getHealth,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 60 * 1000, // Check every minute
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    onSuccess: (data) => {
      if (data.success) {
        setConnectionStatus('connected');
      } else {
        setConnectionStatus('disconnected');
      }
    },
    onError: (error) => {
      const appError = handleQueryError(error);
      console.error('Health check failed:', appError);
      
      setConnectionStatus('disconnected');
      
      // Don't add error to store for health checks as they're frequent
      // and would spam the error log
    },
  });
};

/**
 * Hook for connectivity ping
 */
export const usePing = (
  enabled: boolean = true,
  interval: number = 30000 // 30 seconds
): UseQueryResult<{ success: boolean; timestamp: Date }, Error> => {
  const { setConnectionStatus, updateLastActivity } = useAppStore();
  
  return useQuery({
    queryKey: ['ping'],
    queryFn: ping,
    enabled,
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 30 * 1000, // 30 seconds
    refetchInterval: interval,
    refetchOnWindowFocus: false, // Don't ping on focus
    refetchOnReconnect: true,
    retry: 2,
    retryDelay: 1000,
    onSuccess: (data) => {
      if (data.success) {
        setConnectionStatus('connected');
        updateLastActivity();
      } else {
        setConnectionStatus('disconnected');
      }
    },
    onError: (error) => {
      console.warn('Ping failed:', error.message);
      setConnectionStatus('disconnected');
    },
  });
};

/**
 * Hook to check if the system is online
 */
export const useOnlineStatus = (): {
  isOnline: boolean;
  isHealthy: boolean;
  lastCheck: Date | null;
} => {
  const { data: healthData, isSuccess: healthSuccess, dataUpdatedAt } = useHealth();
  const { data: pingData, isSuccess: pingSuccess } = usePing();
  
  const isOnline = navigator.onLine && (pingSuccess || healthSuccess);
  const isHealthy = healthData?.success || false;
  const lastCheck = dataUpdatedAt ? new Date(dataUpdatedAt) : null;
  
  return {
    isOnline,
    isHealthy,
    lastCheck,
  };
};

/**
 * Hook for automatic reconnection attempts
 */
export const useAutoReconnect = (enabled: boolean = true): void => {
  const { setConnectionStatus } = useAppStore();
  const { isOnline, isHealthy } = useOnlineStatus();
  
  // Use ping with shorter interval when disconnected
  const shouldPing = enabled && (!isOnline || !isHealthy);
  const pingInterval = shouldPing ? 5000 : 30000; // 5s when disconnected, 30s when connected
  
  usePing(enabled, pingInterval);
  
  // Update connection status based on online status
  React.useEffect(() => {
    if (!enabled) return;
    
    if (isOnline && isHealthy) {
      setConnectionStatus('connected');
    } else if (isOnline && !isHealthy) {
      setConnectionStatus('reconnecting');
    } else {
      setConnectionStatus('disconnected');
    }
  }, [isOnline, isHealthy, enabled, setConnectionStatus]);
};

// Add React import for useEffect
import React from 'react';