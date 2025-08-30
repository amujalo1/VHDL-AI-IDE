/**
 * React Query hooks for AI operations (generate, explain, modify)
 */

import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { generateCode, explainCode, modifyCode } from '../services';
import { handleQueryError } from '../queryClient';
import { 
  GenerateCodeRequest, 
  GenerateCodeResponse,
  ExplainCodeRequest,
  ExplainCodeResponse,
  ModifyCodeRequest,
  ModifyCodeResponse
} from '../../types/ai';
import { useAppStore } from '../../store';
import { AIOperation } from '../../types/ai';
import { aiResponseCache } from '../../utils/cache';

/**
 * Hook for code generation
 */
export const useGenerateCode = (): UseMutationResult<
  GenerateCodeResponse,
  Error,
  GenerateCodeRequest
> => {
  const { 
    addOperation, 
    updateOperation, 
    addOutput, 
    updateTabContent, 
    addHistoryEntry,
    setLoading 
  } = useAppStore();
  
  return useMutation({
    mutationFn: async (request: GenerateCodeRequest) => {
      // Check cache first
      const cacheKey = `generate:${request.prompt}:${request.model}`;
      const cached = aiResponseCache.get(request.prompt, request.model);
      
      if (cached) {
        // Add cache hit indicator to output
        addOutput({
          type: 'info',
          content: 'Using cached response for faster generation',
          model: request.model,
          metadata: { cached: true },
        });
        return cached;
      }
      
      // Make API call and cache result
      const result = await generateCode(request);
      if (result.success && result.data) {
        aiResponseCache.set(request.prompt, request.model, result);
      }
      
      return result;
    },
    onMutate: (variables) => {
      // Set loading state
      setLoading(true, 'Generating VHDL code...');
      
      // Add operation to store
      const operation: Omit<AIOperation, 'id' | 'timestamp'> = {
        type: 'generate',
        status: 'pending',
        model: variables.model,
        prompt: variables.prompt,
      };
      
      addOperation(operation);
      
      // Return context for rollback
      return { operation };
    },
    onSuccess: (data, variables, context) => {
      setLoading(false);
      
      if (data.success && data.data) {
        // Update operation status
        if (context?.operation) {
          const operations = useAppStore.getState().ai.operations;
          const currentOp = operations[0]; // Most recent operation
          if (currentOp) {
            updateOperation(currentOp.id, {
              status: 'completed',
              result: data.data,
              duration: Date.now() - currentOp.timestamp.getTime(),
            });
          }
        }
        
        // Update editor tabs with generated code
        updateTabContent('design', data.data.design);
        updateTabContent('testbench', data.data.testbench);
        
        // Add to code history
        addHistoryEntry({
          action: 'generate',
          prompt: variables.prompt,
          model: variables.model,
          designCode: data.data.design,
          testbenchCode: data.data.testbench,
          description: `Generated code using ${variables.model}`,
        });
        
        // Add success output
        addOutput({
          type: 'generation',
          content: `Successfully generated VHDL code using ${variables.model}`,
          model: variables.model,
          metadata: {
            operation: 'generate',
            codeLength: data.data.design.length + data.data.testbench.length,
            model: variables.model,
            provider: data.data.model || variables.model,
          },
        });
      } else {
        // Handle API success but operation failure
        const errorMessage = data.error || 'Code generation failed';
        
        addOutput({
          type: 'error',
          content: errorMessage,
          model: variables.model,
        });
        
        if (context?.operation) {
          const operations = useAppStore.getState().ai.operations;
          const currentOp = operations[0];
          if (currentOp) {
            updateOperation(currentOp.id, {
              status: 'failed',
              error: errorMessage,
            });
          }
        }
      }
    },
    onError: (error, variables, context) => {
      setLoading(false);
      
      const appError = handleQueryError(error);
      console.error('Code generation failed:', appError);
      
      // Update operation status
      if (context?.operation) {
        const operations = useAppStore.getState().ai.operations;
        const currentOp = operations[0];
        if (currentOp) {
          updateOperation(currentOp.id, {
            status: 'failed',
            error: appError.message,
          });
        }
      }
      
      // Add error output
      addOutput({
        type: 'error',
        content: appError.message,
        model: variables.model,
        metadata: {
          operation: 'generate',
          model: variables.model,
        },
      });
      
      // Add error to session
      useAppStore.getState().addError(appError);
    },
  });
};

/**
 * Hook for code explanation
 */
export const useExplainCode = (): UseMutationResult<
  ExplainCodeResponse,
  Error,
  ExplainCodeRequest
> => {
  const { 
    addOperation, 
    updateOperation, 
    addOutput,
    setLoading 
  } = useAppStore();
  
  return useMutation({
    mutationFn: async (request: ExplainCodeRequest) => {
      // Check cache first
      const cached = aiResponseCache.get(`explain:${request.code}`, request.model);
      
      if (cached) {
        addOutput({
          type: 'info',
          content: 'Using cached explanation for faster response',
          model: request.model,
          metadata: { cached: true },
        });
        return cached;
      }
      
      // Make API call and cache result
      const result = await explainCode(request);
      if (result.success && result.data) {
        aiResponseCache.set(`explain:${request.code}`, request.model, result);
      }
      
      return result;
    },
    onMutate: (variables) => {
      setLoading(true, 'Explaining code...');
      
      const operation: Omit<AIOperation, 'id' | 'timestamp'> = {
        type: 'explain',
        status: 'pending',
        model: variables.model,
        input: variables.code,
      };
      
      addOperation(operation);
      
      return { operation };
    },
    onSuccess: (data, variables, context) => {
      setLoading(false);
      
      if (data.success && data.data) {
        // Update operation status
        if (context?.operation) {
          const operations = useAppStore.getState().ai.operations;
          const currentOp = operations[0];
          if (currentOp) {
            updateOperation(currentOp.id, {
              status: 'completed',
              result: data.data,
              duration: Date.now() - currentOp.timestamp.getTime(),
            });
          }
        }
        
        // Add explanation output
        addOutput({
          type: 'explanation',
          content: data.data.explanation,
          model: variables.model,
          metadata: {
            operation: 'explain',
            codeLength: variables.code.length,
            model: variables.model,
            provider: data.data.model || variables.model,
          },
        });
      } else {
        const errorMessage = data.error || 'Code explanation failed';
        
        addOutput({
          type: 'error',
          content: errorMessage,
          model: variables.model,
        });
        
        if (context?.operation) {
          const operations = useAppStore.getState().ai.operations;
          const currentOp = operations[0];
          if (currentOp) {
            updateOperation(currentOp.id, {
              status: 'failed',
              error: errorMessage,
            });
          }
        }
      }
    },
    onError: (error, variables, context) => {
      setLoading(false);
      
      const appError = handleQueryError(error);
      console.error('Code explanation failed:', appError);
      
      if (context?.operation) {
        const operations = useAppStore.getState().ai.operations;
        const currentOp = operations[0];
        if (currentOp) {
          updateOperation(currentOp.id, {
            status: 'failed',
            error: appError.message,
          });
        }
      }
      
      addOutput({
        type: 'error',
        content: appError.message,
        model: variables.model,
        metadata: {
          operation: 'explain',
          model: variables.model,
        },
      });
      
      useAppStore.getState().addError(appError);
    },
  });
};

/**
 * Hook for code modification
 */
export const useModifyCode = (): UseMutationResult<
  ModifyCodeResponse,
  Error,
  ModifyCodeRequest & { tab: 'design' | 'testbench' }
> => {
  const { 
    addOperation, 
    updateOperation, 
    addOutput, 
    updateTabContent,
    addHistoryEntry,
    setLoading 
  } = useAppStore();
  
  return useMutation({
    mutationFn: ({ tab, ...request }) => modifyCode(request),
    onMutate: (variables) => {
      setLoading(true, 'Modifying code...');
      
      const operation: Omit<AIOperation, 'id' | 'timestamp'> = {
        type: 'modify',
        status: 'pending',
        model: variables.model,
        input: variables.originalCode,
        prompt: variables.modificationPrompt,
      };
      
      addOperation(operation);
      
      return { operation, originalCode: variables.originalCode, tab: variables.tab };
    },
    onSuccess: (data, variables, context) => {
      setLoading(false);
      
      if (data.success && data.data) {
        // Update operation status
        if (context?.operation) {
          const operations = useAppStore.getState().ai.operations;
          const currentOp = operations[0];
          if (currentOp) {
            updateOperation(currentOp.id, {
              status: 'completed',
              result: data.data,
              duration: Date.now() - currentOp.timestamp.getTime(),
            });
          }
        }
        
        // Update the appropriate tab with modified code
        updateTabContent(variables.tab, data.data.modifiedCode);
        
        // Add to code history
        const currentState = useAppStore.getState();
        addHistoryEntry({
          action: 'modify',
          prompt: variables.modificationPrompt,
          model: variables.model,
          designCode: variables.tab === 'design' 
            ? data.data.modifiedCode 
            : currentState.code.tabs.find(t => t.id === 'design')?.content || '',
          testbenchCode: variables.tab === 'testbench' 
            ? data.data.modifiedCode 
            : currentState.code.tabs.find(t => t.id === 'testbench')?.content || '',
          description: `Modified ${variables.tab} code using ${variables.model}`,
        });
        
        // Add success output
        addOutput({
          type: 'modification',
          content: `Successfully modified ${variables.tab} code using ${variables.model}`,
          model: variables.model,
          metadata: {
            operation: 'modify',
            codeLength: data.data.modifiedCode.length,
            model: variables.model,
            provider: data.data.model || variables.model,
          },
        });
      } else {
        const errorMessage = data.error || 'Code modification failed';
        
        addOutput({
          type: 'error',
          content: errorMessage,
          model: variables.model,
        });
        
        if (context?.operation) {
          const operations = useAppStore.getState().ai.operations;
          const currentOp = operations[0];
          if (currentOp) {
            updateOperation(currentOp.id, {
              status: 'failed',
              error: errorMessage,
            });
          }
        }
      }
    },
    onError: (error, variables, context) => {
      setLoading(false);
      
      const appError = handleQueryError(error);
      console.error('Code modification failed:', appError);
      
      if (context?.operation) {
        const operations = useAppStore.getState().ai.operations;
        const currentOp = operations[0];
        if (currentOp) {
          updateOperation(currentOp.id, {
            status: 'failed',
            error: appError.message,
          });
        }
      }
      
      addOutput({
        type: 'error',
        content: appError.message,
        model: variables.model,
        metadata: {
          operation: 'modify',
          model: variables.model,
        },
      });
      
      useAppStore.getState().addError(appError);
    },
  });
};