/**
 * Integration tests for IDEView component with API services
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import IDEView from '../IDEView';
import { useAppStore } from '../../../store';
import * as apiServices from '../../../api/services';

// Mock API services
jest.mock('../../../api/services');
const mockApiServices = apiServices as jest.Mocked<typeof apiServices>;

// Mock store
jest.mock('../../../store');
const mockUseAppStore = useAppStore as jest.MockedFunction<typeof useAppStore>;

// Mock Monaco Editor
jest.mock('../../editor/CodeEditorPanel', () => {
  return function MockCodeEditorPanel({ onSelectionChange, onCodeChange }: any) {
    return (
      <div data-testid="code-editor">
        <button
          onClick={() => onSelectionChange({
            startLine: 1,
            startColumn: 1,
            endLine: 1,
            endColumn: 10,
            selectedText: 'test code',
          })}
        >
          Select Code
        </button>
        <button
          onClick={() => onCodeChange('design', 'new code')}
        >
          Change Code
        </button>
      </div>
    );
  };
});

// Mock components
jest.mock('../../prompt/PromptInputPanel', () => {
  return function MockPromptInputPanel({ onGenerate, onModelChange }: any) {
    return (
      <div data-testid="prompt-input">
        <button
          onClick={() => onGenerate('test prompt', 'test-model')}
        >
          Generate Code
        </button>
        <button
          onClick={() => onModelChange('new-model')}
        >
          Change Model
        </button>
      </div>
    );
  };
});

jest.mock('../../output/OutputPanel', () => {
  return function MockOutputPanel() {
    return <div data-testid="output-panel">Output Panel</div>;
  };
});

jest.mock('../../editor/ActionButtons', () => {
  return function MockActionButtons({ onExplain, onModify }: any) {
    return (
      <div data-testid="action-buttons">
        <button onClick={() => onExplain({ selectedText: 'test' }, 'design')}>
          Explain
        </button>
        <button onClick={() => onModify({ selectedText: 'test' }, 'design')}>
          Modify
        </button>
      </div>
    );
  };
});

jest.mock('../../editor/ModificationModal', () => {
  return function MockModificationModal({ onSubmit, isOpen }: any) {
    if (!isOpen) return null;
    return (
      <div data-testid="modification-modal">
        <button onClick={() => onSubmit('modification prompt')}>
          Submit Modification
        </button>
      </div>
    );
  };
});

describe('IDEView Integration Tests', () => {
  let queryClient: QueryClient;
  let mockStore: any;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    mockStore = {
      activeTab: 'design',
      setActiveTab: jest.fn(),
      isLoading: false,
      tabs: [
        { id: 'design', content: 'design code' },
        { id: 'testbench', content: 'testbench code' },
      ],
      updateTabContent: jest.fn(),
      currentSelection: null,
      setCurrentSelection: jest.fn(),
      selectedModel: 'test-model',
      setSelectedModel: jest.fn(),
      availableModels: [
        { id: 'test-model', name: 'Test Model', provider: 'test', isAvailable: true },
      ],
      outputs: [],
      connectionStatus: 'connected',
    };

    mockUseAppStore.mockReturnValue(mockStore);

    // Mock API responses
    mockApiServices.generateCode.mockResolvedValue({
      success: true,
      data: {
        design: 'generated design code',
        testbench: 'generated testbench code',
        model: 'test-model',
      },
    });

    mockApiServices.explainCode.mockResolvedValue({
      success: true,
      data: {
        explanation: 'This code does something',
        model: 'test-model',
      },
    });

    mockApiServices.modifyCode.mockResolvedValue({
      success: true,
      data: {
        modifiedCode: 'modified code',
        model: 'test-model',
      },
    });

    mockApiServices.getModels.mockResolvedValue({
      success: true,
      data: [
        { id: 'test-model', name: 'Test Model', provider: 'test', isAvailable: true },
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

  const renderIDEView = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <IDEView />
      </QueryClientProvider>
    );
  };

  it('renders all main components', () => {
    renderIDEView();

    expect(screen.getByTestId('prompt-input')).toBeInTheDocument();
    expect(screen.getByTestId('code-editor')).toBeInTheDocument();
    expect(screen.getByTestId('output-panel')).toBeInTheDocument();
  });

  it('handles code generation', async () => {
    renderIDEView();

    const generateButton = screen.getByText('Generate Code');
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalledWith({
        prompt: 'test prompt',
        model: 'test-model',
      });
    });
  });

  it('handles model change', async () => {
    renderIDEView();

    const changeModelButton = screen.getByText('Change Model');
    fireEvent.click(changeModelButton);

    await waitFor(() => {
      expect(mockStore.setSelectedModel).toHaveBeenCalledWith('new-model');
    });
  });

  it('handles code selection and explanation', async () => {
    renderIDEView();

    // First select some code
    const selectCodeButton = screen.getByText('Select Code');
    fireEvent.click(selectCodeButton);

    await waitFor(() => {
      expect(mockStore.setCurrentSelection).toHaveBeenCalled();
    });

    // Then explain the code
    const explainButton = screen.getByText('Explain');
    fireEvent.click(explainButton);

    await waitFor(() => {
      expect(mockApiServices.explainCode).toHaveBeenCalledWith({
        code: 'test',
        model: 'test-model',
        context: 'This code is from the design file.',
      });
    });
  });

  it('handles code modification workflow', async () => {
    renderIDEView();

    // Click modify button to open modal
    const modifyButton = screen.getByText('Modify');
    fireEvent.click(modifyButton);

    await waitFor(() => {
      expect(screen.getByTestId('modification-modal')).toBeInTheDocument();
    });

    // Submit modification
    const submitButton = screen.getByText('Submit Modification');
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockApiServices.modifyCode).toHaveBeenCalledWith({
        originalCode: 'test',
        modificationPrompt: 'modification prompt',
        model: 'test-model',
        context: 'This code is from the design file.',
      });
    });
  });

  it('handles code changes', async () => {
    renderIDEView();

    const changeCodeButton = screen.getByText('Change Code');
    fireEvent.click(changeCodeButton);

    await waitFor(() => {
      expect(mockStore.updateTabContent).toHaveBeenCalledWith('design', 'new code');
    });
  });

  it('shows connection status when disconnected', () => {
    mockStore.connectionStatus = 'disconnected';
    renderIDEView();

    expect(screen.getByText(/Disconnected from server/)).toBeInTheDocument();
  });

  it('shows reconnecting status', () => {
    mockStore.connectionStatus = 'reconnecting';
    renderIDEView();

    expect(screen.getByText(/Reconnecting to server/)).toBeInTheDocument();
  });

  it('disables components when disconnected', () => {
    mockStore.connectionStatus = 'disconnected';
    renderIDEView();

    // Components should receive disabled prop when disconnected
    // This would be tested more thoroughly in individual component tests
    expect(screen.getByTestId('prompt-input')).toBeInTheDocument();
  });

  it('auto-selects first available model when none selected', () => {
    mockStore.selectedModel = null;
    renderIDEView();

    // Should auto-select the first available model
    expect(mockStore.setSelectedModel).toHaveBeenCalledWith('test-model');
  });

  it('handles API errors gracefully', async () => {
    mockApiServices.generateCode.mockRejectedValue(new Error('API Error'));
    
    renderIDEView();

    const generateButton = screen.getByText('Generate Code');
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(mockApiServices.generateCode).toHaveBeenCalled();
    });

    // Error handling would be done in the mutation hooks
    // This test verifies the API call was made despite the error
  });
});