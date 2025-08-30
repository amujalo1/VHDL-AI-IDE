/**
 * Tests for AI operations hooks
 */

import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useGenerateCode, useExplainCode, useModifyCode } from '../useAIOperations';
import * as services from '../../services';
import { useAppStore } from '../../../store';

// Mock the services
jest.mock('../../services');
const mockedServices = services as jest.Mocked<typeof services>;

// Mock the store
jest.mock('../../../store');
const mockedStore = useAppStore as jest.MockedFunction<typeof useAppStore>;

// Mock crypto.randomUUID
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: () => 'test-uuid-' + Math.random().toString(36).substr(2, 9),
  },
});

describe('AI Operations Hooks', () => {
  let queryClient: QueryClient;
  let wrapper: React.FC<{ children: React.ReactNode }>;
  
  // Mock store functions
  const mockStoreFunctions = {
    addOperation: jest.fn(),
    updateOperation: jest.fn(),
    addOutput: jest.fn(),
    updateTabContent: jest.fn(),
    addHistoryEntry: jest.fn(),
    setLoading: jest.fn(),
    addError: jest.fn(),
    ai: { operations: [] },
    code: { tabs: [{ id: 'design', content: '' }, { id: 'testbench', content: '' }] },
  };

  beforeEach(() => {
    // Create a new QueryClient for each test
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    
    // Create wrapper component
    wrapper = ({ children }) => (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Setup store mock
    mockedStore.mockReturnValue(mockStoreFunctions as any);
    
    // Mock getState
    (useAppStore as any).getState = jest.fn().mockReturnValue(mockStoreFunctions);
  });

  describe('useGenerateCode', () => {
    it('should handle successful code generation', async () => {
      const mockResponse = {
        success: true,
        data: {
          design: 'entity test is\nend test;',
          testbench: 'entity test_tb is\nend test_tb;',
          model: 'gpt-4',
        },
      };
      
      mockedServices.generateCode.mockResolvedValue(mockResponse);
      
      const { result } = renderHook(() => useGenerateCode(), { wrapper });
      
      const request = {
        prompt: 'Create a simple counter',
        model: 'gpt-4',
      };
      
      result.current.mutate(request);
      
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });
      
      expect(mockedServices.generateCode).toHaveBeenCalledWith(request);
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(true, 'Generating VHDL code...');
      expect(mockStoreFunctions.addOperation).toHaveBeenCalled();
      expect(mockStoreFunctions.updateTabContent).toHaveBeenCalledWith('design', mockResponse.data.design);
      expect(mockStoreFunctions.updateTabContent).toHaveBeenCalledWith('testbench', mockResponse.data.testbench);
      expect(mockStoreFunctions.addHistoryEntry).toHaveBeenCalled();
      expect(mockStoreFunctions.addOutput).toHaveBeenCalled();
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(false);
    });

    it('should handle code generation failure', async () => {
      const mockError = new Error('Network error');
      mockedServices.generateCode.mockRejectedValue(mockError);
      
      const { result } = renderHook(() => useGenerateCode(), { wrapper });
      
      const request = {
        prompt: 'Create a simple counter',
        model: 'gpt-4',
      };
      
      result.current.mutate(request);
      
      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });
      
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(false);
      expect(mockStoreFunctions.addOutput).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'error',
          model: 'gpt-4',
        })
      );
    });

    it('should handle API success but operation failure', async () => {
      const mockResponse = {
        success: false,
        error: 'Invalid prompt',
      };
      
      mockedServices.generateCode.mockResolvedValue(mockResponse);
      
      const { result } = renderHook(() => useGenerateCode(), { wrapper });
      
      const request = {
        prompt: '',
        model: 'gpt-4',
      };
      
      result.current.mutate(request);
      
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });
      
      expect(mockStoreFunctions.addOutput).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'error',
          content: 'Invalid prompt',
          model: 'gpt-4',
        })
      );
    });
  });

  describe('useExplainCode', () => {
    it('should handle successful code explanation', async () => {
      const mockResponse = {
        success: true,
        data: {
          explanation: 'This is a simple VHDL entity declaration.',
          model: 'gpt-4',
        },
      };
      
      mockedServices.explainCode.mockResolvedValue(mockResponse);
      
      const { result } = renderHook(() => useExplainCode(), { wrapper });
      
      const request = {
        code: 'entity test is\nend test;',
        model: 'gpt-4',
      };
      
      result.current.mutate(request);
      
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });
      
      expect(mockedServices.explainCode).toHaveBeenCalledWith(request);
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(true, 'Explaining code...');
      expect(mockStoreFunctions.addOutput).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'explanation',
          content: mockResponse.data.explanation,
          model: 'gpt-4',
        })
      );
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(false);
    });
  });

  describe('useModifyCode', () => {
    it('should handle successful code modification', async () => {
      const mockResponse = {
        success: true,
        data: {
          modifiedCode: 'entity test_modified is\nend test_modified;',
          model: 'gpt-4',
        },
      };
      
      mockedServices.modifyCode.mockResolvedValue(mockResponse);
      
      const { result } = renderHook(() => useModifyCode(), { wrapper });
      
      const request = {
        originalCode: 'entity test is\nend test;',
        modificationPrompt: 'Change the entity name to test_modified',
        model: 'gpt-4',
        tab: 'design' as const,
      };
      
      result.current.mutate(request);
      
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });
      
      expect(mockedServices.modifyCode).toHaveBeenCalledWith({
        originalCode: request.originalCode,
        modificationPrompt: request.modificationPrompt,
        model: request.model,
      });
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(true, 'Modifying code...');
      expect(mockStoreFunctions.updateTabContent).toHaveBeenCalledWith('design', mockResponse.data.modifiedCode);
      expect(mockStoreFunctions.addHistoryEntry).toHaveBeenCalled();
      expect(mockStoreFunctions.addOutput).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'modification',
          model: 'gpt-4',
        })
      );
      expect(mockStoreFunctions.setLoading).toHaveBeenCalledWith(false);
    });
  });
});