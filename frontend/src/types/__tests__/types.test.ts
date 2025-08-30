/**
 * Type validation tests to ensure all interfaces work correctly together
 */

import {
  AIModel,
  GenerateCodeRequest,
  ExplainCodeRequest,
  ModifyCodeRequest,
  EditorSelection,
  OutputEntry,
  AppState,
  PromptInputPanelProps,
  CodeEditorPanelProps,
  OutputPanelProps,
  validateAIModel,
  validateGenerateCodeRequest,
  validateEditorSelection,
  createDefaultUserPreferences
} from '../index';

describe('Type System Validation', () => {
  describe('AI Types', () => {
    it('should validate AIModel correctly', () => {
      const validModel: AIModel = {
        id: 'gpt-4',
        name: 'GPT-4',
        provider: 'OpenAI',
        isAvailable: true
      };

      expect(validateAIModel(validModel)).toBe(true);
      expect(validateAIModel({})).toBe(false);
      expect(validateAIModel(null)).toBe(false);
    });

    it('should validate GenerateCodeRequest correctly', () => {
      const validRequest: GenerateCodeRequest = {
        prompt: 'Create a simple counter in VHDL',
        model: 'gpt-4',
        userId: 'user123'
      };

      expect(validateGenerateCodeRequest(validRequest)).toBe(true);
      
      const invalidRequest = {
        prompt: 'short', // Too short
        model: 'gpt-4'
      };
      
      expect(validateGenerateCodeRequest(invalidRequest)).toBe(false);
    });
  });

  describe('Editor Types', () => {
    it('should validate EditorSelection correctly', () => {
      const validSelection: EditorSelection = {
        startLine: 1,
        startColumn: 1,
        endLine: 5,
        endColumn: 10,
        selectedText: 'entity counter is'
      };

      expect(validateEditorSelection(validSelection)).toBe(true);
      
      const invalidSelection = {
        startLine: 0, // Invalid line number
        startColumn: 1,
        endLine: 5,
        endColumn: 10,
        selectedText: 'text'
      };
      
      expect(validateEditorSelection(invalidSelection)).toBe(false);
    });
  });

  describe('Component Props', () => {
    it('should define PromptInputPanelProps correctly', () => {
      const mockProps: PromptInputPanelProps = {
        onGenerate: (prompt: string, model: string) => {},
        isLoading: false,
        availableModels: [],
        selectedModel: 'gpt-4',
        onModelChange: (modelId: string) => {},
        prompt: 'Test prompt',
        onPromptChange: (prompt: string) => {}
      };

      expect(mockProps).toBeDefined();
      expect(typeof mockProps.onGenerate).toBe('function');
      expect(typeof mockProps.isLoading).toBe('boolean');
    });

    it('should define CodeEditorPanelProps correctly', () => {
      const mockProps: CodeEditorPanelProps = {
        tabs: [
          {
            id: 'design',
            label: 'design.vhd',
            filename: 'design.vhd',
            content: '',
            isDirty: false
          }
        ],
        activeTab: 'design',
        onTabChange: (tab) => {},
        onCodeChange: (tab, code) => {},
        onSelectionChange: (selection) => {}
      };

      expect(mockProps).toBeDefined();
      expect(mockProps.activeTab).toBe('design');
    });
  });

  describe('State Management', () => {
    it('should define AppState structure correctly', () => {
      const mockState: Partial<AppState> = {
        ui: {
          activeTab: 'design',
          isLoading: false,
          sidebarOpen: false,
          settingsOpen: false,
          historyPanelOpen: false,
          modificationModalOpen: false,
          theme: 'light',
          layout: 'desktop',
          notifications: []
        },
        code: {
          tabs: [],
          currentSelection: null,
          hasUnsavedChanges: false,
          history: [],
          autoSaveEnabled: true
        }
      };

      expect(mockState.ui?.activeTab).toBe('design');
      expect(mockState.ui?.theme).toBe('light');
      expect(mockState.code?.autoSaveEnabled).toBe(true);
    });
  });

  describe('Utility Functions', () => {
    it('should create default user preferences', () => {
      const prefs = createDefaultUserPreferences();
      
      expect(prefs.editorTheme).toBe('light');
      expect(prefs.fontSize).toBe(14);
      expect(prefs.autoSave).toBe(true);
      expect(prefs.showLineNumbers).toBe(true);
    });
  });

  describe('Output Types', () => {
    it('should define OutputEntry correctly', () => {
      const entry: OutputEntry = {
        id: 'output-1',
        type: 'success',
        content: 'Code generated successfully',
        timestamp: new Date(),
        model: 'gpt-4',
        duration: 1500
      };

      expect(entry.type).toBe('success');
      expect(typeof entry.content).toBe('string');
      expect(entry.timestamp instanceof Date).toBe(true);
    });
  });
});

// Type compatibility tests
describe('Type Compatibility', () => {
  it('should allow proper type assignments', () => {
    // Test that types can be assigned correctly
    const model: AIModel = {
      id: 'test',
      name: 'Test Model',
      provider: 'Test Provider',
      isAvailable: true
    };

    const request: GenerateCodeRequest = {
      prompt: 'Generate a VHDL counter',
      model: model.id
    };

    const selection: EditorSelection = {
      startLine: 1,
      startColumn: 1,
      endLine: 1,
      endColumn: 10,
      selectedText: 'entity'
    };

    // These should compile without errors
    expect(model.id).toBe('test');
    expect(request.model).toBe(model.id);
    expect(selection.selectedText).toBe('entity');
  });
});