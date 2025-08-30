/**
 * Tests for useAIOperations hook
 */

import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useAIOperations } from '../useAIOperations';
import * as apiServices from '../../api/services';
import { mockGenerateCodeResponse, mockExplainCodeResponse, mockModifyCodeResponse } from '../../__tests__/mocks/apiMocks';

// Mock API services
jest.mock('../../api/services');
const mockApiServices = apiServices as jest.Mocked<typeof apiServices>;

describe('useAIOperations', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    // Reset mocks
    jest.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  it('provides generate code mutation', async () => {
    mockApiServices.generateCode.mockResolvedValue(mockGenerateCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    expect(result.current.generateCode).toBeDefined();
    expect(typeof result.current.generateCode.mutate).toBe('function');
    expect(result.current.generateCode.isLoading).toBe(false);
  });

  it('provides explain code mutation', async () => {
    mockApiServices.explainCode.mockResolvedValue(mockExplainCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    expect(result.current.explainCode).toBeDefined();
    expect(typeof result.current.explainCode.mutate).toBe('function');
    expect(result.current.explainCode.isLoading).toBe(false);
  });

  it('provides modify code mutation', async () => {
    mockApiServices.modifyCode.mockResolvedValue(mockModifyCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    expect(result.current.modifyCode).toBeDefined();
    expect(typeof result.current.modifyCode.mutate).toBe('function');
    expect(result.current.modifyCode.isLoading).toBe(false);
  });

  it('handles successful code generation', async () => {
    mockApiServices.generateCode.mockResolvedValue(mockGenerateCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    const onSuccess = jest.fn();
    const onError = jest.fn();

    result.current.generateCode.mutate(
      { prompt: 'Create a counter', model: 'test-model' },
      { onSuccess, onError }
    );

    await waitFor(() => {
      expect(result.current.generateCode.isSuccess).toBe(true);
    });

    expect(mockApiServices.generateCode).toHaveBeenCalledWith({
      prompt: 'Create a counter',
      model: 'test-model',
    });
    expect(onSuccess).toHaveBeenCalledWith(mockGenerateCodeResponse);
    expect(onError).not.toHaveBeenCalled();
  });

  it('handles code generation errors', async () => {
    const error = new Error('Generation failed');
    mockApiServices.generateCode.mockRejectedValue(error);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    const onSuccess = jest.fn();
    const onError = jest.fn();

    result.current.generateCode.mutate(
      { prompt: 'Create a counter', model: 'test-model' },
      { onSuccess, onError }
    );

    await waitFor(() => {
      expect(result.current.generateCode.isError).toBe(true);
    });

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(error);
  });

  it('handles successful code explanation', async () => {
    mockApiServices.explainCode.mockResolvedValue(mockExplainCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    const onSuccess = jest.fn();

    result.current.explainCode.mutate(
      { code: 'entity test;', model: 'test-model', context: 'design' },
      { onSuccess }
    );

    await waitFor(() => {
      expect(result.current.explainCode.isSuccess).toBe(true);
    });

    expect(mockApiServices.explainCode).toHaveBeenCalledWith({
      code: 'entity test;',
      model: 'test-model',
      context: 'design',
    });
    expect(onSuccess).toHaveBeenCalledWith(mockExplainCodeResponse);
  });

  it('handles successful code modification', async () => {
    mockApiServices.modifyCode.mockResolvedValue(mockModifyCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    const onSuccess = jest.fn();

    result.current.modifyCode.mutate(
      {
        originalCode: 'entity test;',
        modificationPrompt: 'Add reset',
        model: 'test-model',
        context: 'design',
      },
      { onSuccess }
    );

    await waitFor(() => {
      expect(result.current.modifyCode.isSuccess).toBe(true);
    });

    expect(mockApiServices.modifyCode).toHaveBeenCalledWith({
      originalCode: 'entity test;',
      modificationPrompt: 'Add reset',
      model: 'test-model',
      context: 'design',
    });
    expect(onSuccess).toHaveBeenCalledWith(mockModifyCodeResponse);
  });

  it('tracks loading states correctly', async () => {
    // Mock a slow API call
    mockApiServices.generateCode.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve(mockGenerateCodeResponse), 100))
    );

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    expect(result.current.generateCode.isLoading).toBe(false);

    result.current.generateCode.mutate({
      prompt: 'Create a counter',
      model: 'test-model',
    });

    // Should be loading immediately after mutation
    expect(result.current.generateCode.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.generateCode.isLoading).toBe(false);
    });

    expect(result.current.generateCode.isSuccess).toBe(true);
  });

  it('provides access to mutation data', async () => {
    mockApiServices.generateCode.mockResolvedValue(mockGenerateCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    result.current.generateCode.mutate({
      prompt: 'Create a counter',
      model: 'test-model',
    });

    await waitFor(() => {
      expect(result.current.generateCode.data).toEqual(mockGenerateCodeResponse);
    });
  });

  it('provides access to mutation errors', async () => {
    const error = new Error('API Error');
    mockApiServices.generateCode.mockRejectedValue(error);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    result.current.generateCode.mutate({
      prompt: 'Create a counter',
      model: 'test-model',
    });

    await waitFor(() => {
      expect(result.current.generateCode.error).toEqual(error);
    });
  });

  it('allows resetting mutations', async () => {
    mockApiServices.generateCode.mockResolvedValue(mockGenerateCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    // Perform mutation
    result.current.generateCode.mutate({
      prompt: 'Create a counter',
      model: 'test-model',
    });

    await waitFor(() => {
      expect(result.current.generateCode.isSuccess).toBe(true);
    });

    // Reset mutation
    result.current.generateCode.reset();

    expect(result.current.generateCode.isSuccess).toBe(false);
    expect(result.current.generateCode.data).toBeUndefined();
    expect(result.current.generateCode.error).toBeNull();
  });

  it('handles multiple concurrent mutations', async () => {
    mockApiServices.generateCode.mockResolvedValue(mockGenerateCodeResponse);
    mockApiServices.explainCode.mockResolvedValue(mockExplainCodeResponse);

    const { result } = renderHook(() => useAIOperations(), { wrapper });

    // Start both mutations
    result.current.generateCode.mutate({
      prompt: 'Create a counter',
      model: 'test-model',
    });

    result.current.explainCode.mutate({
      code: 'entity test;',
      model: 'test-model',
      context: 'design',
    });

    // Wait for both to complete
    await waitFor(() => {
      expect(result.current.generateCode.isSuccess).toBe(true);
      expect(result.current.explainCode.isSuccess).toBe(true);
    });

    expect(mockApiServices.generateCode).toHaveBeenCalled();
    expect(mockApiServices.explainCode).toHaveBeenCalled();
  });
});