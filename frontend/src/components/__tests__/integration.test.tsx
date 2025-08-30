/**
 * Integration tests for component interactions
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import App from '../../App';
import * as apiServices from '../../api/services';

// Mock API services
jest.mock('../../api/services');
const mockApiServices = apiServices as jest.Mocked<typeof apiServices>;

// Mock Monaco Editor to avoid complex setup
jest.mock('../editor/MonacoEditor', () => {
  return function MockMonacoEditor({ value, onChange, onSelectionChange }: any) {
    return (
      <div data-testid="monaco-editor">
        <textarea
          data-testid="editor-textarea"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onSelect={(e) => {
            const target = e.target as HTMLTextAreaElement;
            const start = target.selectionStart;
            const end = target.selectionEnd;
            const selectedText = target.value.substring(start, end);
            
            if (selectedText && onSelectionChange) {
              onSelectionChange({
                startLine: 1,
                startColumn: start,
                endLine: 1,
                endColumn: end,
                selectedText,
              });
            }
          }}
        />
      </div>
    );
  };
});

describe('App Integration Tests', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    // Mock successful API responses
    mockApiServices.generateCode.mockResolvedValue({
      success: true,
      data: {
        design: 'entity test_entity is\nend test_entity;',
        testbench: 'entity test_tb is\nend test_tb;',
        model: 'test-model',
      },
    });

    mockApiServices.explainCode.mockResolvedValue({
      success: true,
      data: {
        explanation: 'This is a VHDL entity declaration.',
        model: 'test-model',
      },
    });

    mockApiServices.modifyCode.mockResolvedValue({
      success: true,
      data: {
        modifiedCode: 'entity modified_entity is\nend modified_entity;',
        model: 'test-model',
      },
    });

    mockApiServices.getModels.mockResolvedValue({
      success: true,
      data: [
        { id: 'test-model', name: 'Test Model', provider: 'test', isAvailable: true },
        { id: 'test-model-2', name: 'Test Model 2', provider: 'test', isAvailable: true },
      ],
    });

    mockApiServices.getHealth.mockResolvedValue({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date(),
        services: [],
        uptime: 1000,
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const renderApp = () => {
    return render(
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </BrowserRouter>
    );
  };

  it('completes full code generation workflow', async () => {
    const user = userEvent.setup();
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // Enter a prompt
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');

    // Click generate button
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    // Wait for code generation to complete
    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalledWith({
        prompt: 'Create a simple counter',
        model: 'test-model',
      });
    });

    // Check that code appears in editor
    await waitFor(() => {
      const designTab = screen.getByText('design.vhd');
      expect(designTab).toBeInTheDocument();
    });
  });

  it('completes code explanation workflow', async () => {
    const user = userEvent.setup();
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // First generate some code
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');
    
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalled();
    });

    // Select some text in the editor
    const editorTextarea = screen.getByTestId('editor-textarea');
    await user.click(editorTextarea);
    
    // Simulate text selection
    fireEvent.select(editorTextarea, {
      target: { selectionStart: 0, selectionEnd: 6, value: 'entity test_entity is\nend test_entity;' }
    });

    // Wait for explain button to appear
    await waitFor(() => {
      const explainButton = screen.getByText('Explain Code Section');
      expect(explainButton).toBeInTheDocument();
    });

    // Click explain button
    const explainButton = screen.getByText('Explain Code Section');
    await user.click(explainButton);

    // Wait for explanation to complete
    await waitFor(() => {
      expect(mockApiServices.explainCode).toHaveBeenCalledWith({
        code: 'entity',
        model: 'test-model',
        context: 'This code is from the design file.',
      });
    });
  });

  it('completes code modification workflow', async () => {
    const user = userEvent.setup();
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // First generate some code
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');
    
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalled();
    });

    // Select some text in the editor
    const editorTextarea = screen.getByTestId('editor-textarea');
    await user.click(editorTextarea);
    
    // Simulate text selection
    fireEvent.select(editorTextarea, {
      target: { selectionStart: 0, selectionEnd: 6, value: 'entity test_entity is\nend test_entity;' }
    });

    // Wait for modify button to appear
    await waitFor(() => {
      const modifyButton = screen.getByText('Modify Code Section');
      expect(modifyButton).toBeInTheDocument();
    });

    // Click modify button
    const modifyButton = screen.getByText('Modify Code Section');
    await user.click(modifyButton);

    // Wait for modal to appear
    await waitFor(() => {
      expect(screen.getByText('Modify Code Section')).toBeInTheDocument();
    });

    // Enter modification prompt
    const modificationInput = screen.getByPlaceholderText(/describe how you want to modify/i);
    await user.type(modificationInput, 'Add a reset signal');

    // Submit modification
    const submitButton = screen.getByText('Apply Modification');
    await user.click(submitButton);

    // Wait for modification to complete
    await waitFor(() => {
      expect(mockApiServices.modifyCode).toHaveBeenCalledWith({
        originalCode: 'entity',
        modificationPrompt: 'Add a reset signal',
        model: 'test-model',
        context: 'This code is from the design file.',
      });
    });
  });

  it('handles model switching', async () => {
    const user = userEvent.setup();
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // Open model selector
    const modelSelector = screen.getByText('Test Model');
    await user.click(modelSelector);

    // Wait for dropdown to appear
    await waitFor(() => {
      expect(screen.getByText('Test Model 2')).toBeInTheDocument();
    });

    // Select different model
    const model2Option = screen.getByText('Test Model 2');
    await user.click(model2Option);

    // Generate code with new model
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');
    
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    // Verify new model is used
    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalledWith({
        prompt: 'Create a simple counter',
        model: 'test-model-2',
      });
    });
  });

  it('handles tab switching between design and testbench', async () => {
    const user = userEvent.setup();
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // Generate some code first
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');
    
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalled();
    });

    // Check initial tab (design)
    const designTab = screen.getByText('design.vhd');
    expect(designTab).toBeInTheDocument();

    // Switch to testbench tab
    const testbenchTab = screen.getByText('testbench.vhd');
    await user.click(testbenchTab);

    // Verify testbench content is shown
    await waitFor(() => {
      const editorTextarea = screen.getByTestId('editor-textarea');
      expect(editorTextarea).toHaveValue('entity test_tb is\nend test_tb;');
    });

    // Switch back to design tab
    await user.click(designTab);

    // Verify design content is shown
    await waitFor(() => {
      const editorTextarea = screen.getByTestId('editor-textarea');
      expect(editorTextarea).toHaveValue('entity test_entity is\nend test_entity;');
    });
  });

  it('handles API errors gracefully', async () => {
    const user = userEvent.setup();
    
    // Mock API error
    mockApiServices.generateCode.mockRejectedValue(new Error('API Error'));
    
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // Try to generate code
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');
    
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    // Wait for error to be handled
    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalled();
    });

    // The error should be handled by React Query and shown in the UI
    // This would depend on how error handling is implemented in the components
  });

  it('preserves user input during navigation', async () => {
    const user = userEvent.setup();
    renderApp();

    // Wait for app to load
    await waitFor(() => {
      expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument();
    });

    // Enter some text in prompt
    const promptInput = screen.getByPlaceholderText(/describe the VHDL logic/i);
    await user.type(promptInput, 'Create a simple counter');

    // Generate code
    const generateButton = screen.getByText('Generate Code');
    await user.click(generateButton);

    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalled();
    });

    // Modify the generated code
    const editorTextarea = screen.getByTestId('editor-textarea');
    await user.clear(editorTextarea);
    await user.type(editorTextarea, 'Modified entity code');

    // Switch tabs and back
    const testbenchTab = screen.getByText('testbench.vhd');
    await user.click(testbenchTab);
    
    const designTab = screen.getByText('design.vhd');
    await user.click(designTab);

    // Verify modified code is preserved
    await waitFor(() => {
      expect(editorTextarea).toHaveValue('Modified entity code');
    });

    // Verify prompt is also preserved
    expect(promptInput).toHaveValue('Create a simple counter');
  });
});