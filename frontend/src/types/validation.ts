/**
 * Type validation and utility functions
 * Ensures type safety and provides runtime validation for critical interfaces
 */

import { 
  AIModel, 
  GenerateCodeRequest, 
  ExplainCodeRequest, 
  ModifyCodeRequest,
  EditorSelection,
  OutputEntry,
  AppError,
  UserPreferences
} from './index';

// Validation functions for runtime type checking
export const validateAIModel = (model: any): model is AIModel => {
  return (
    typeof model === 'object' &&
    typeof model.id === 'string' &&
    typeof model.name === 'string' &&
    typeof model.provider === 'string' &&
    typeof model.isAvailable === 'boolean'
  );
};

export const validateGenerateCodeRequest = (request: any): request is GenerateCodeRequest => {
  return (
    typeof request === 'object' &&
    typeof request.prompt === 'string' &&
    request.prompt.length >= 10 &&
    request.prompt.length <= 5000 &&
    typeof request.model === 'string' &&
    (request.userId === undefined || typeof request.userId === 'string')
  );
};

export const validateExplainCodeRequest = (request: any): request is ExplainCodeRequest => {
  return (
    typeof request === 'object' &&
    typeof request.code === 'string' &&
    request.code.length >= 1 &&
    request.code.length <= 10000 &&
    typeof request.model === 'string' &&
    (request.context === undefined || typeof request.context === 'string')
  );
};

export const validateModifyCodeRequest = (request: any): request is ModifyCodeRequest => {
  return (
    typeof request === 'object' &&
    typeof request.originalCode === 'string' &&
    request.originalCode.length >= 1 &&
    request.originalCode.length <= 10000 &&
    typeof request.modificationPrompt === 'string' &&
    request.modificationPrompt.length >= 5 &&
    request.modificationPrompt.length <= 1000 &&
    typeof request.model === 'string' &&
    (request.context === undefined || typeof request.context === 'string')
  );
};

export const validateEditorSelection = (selection: any): selection is EditorSelection => {
  return (
    typeof selection === 'object' &&
    typeof selection.startLine === 'number' &&
    typeof selection.startColumn === 'number' &&
    typeof selection.endLine === 'number' &&
    typeof selection.endColumn === 'number' &&
    typeof selection.selectedText === 'string' &&
    selection.startLine >= 1 &&
    selection.startColumn >= 1 &&
    selection.endLine >= selection.startLine &&
    (selection.endLine > selection.startLine || selection.endColumn >= selection.startColumn)
  );
};

export const validateOutputEntry = (entry: any): entry is OutputEntry => {
  const validTypes = ['success', 'error', 'explanation', 'modification', 'generation', 'info', 'warning'];
  return (
    typeof entry === 'object' &&
    typeof entry.id === 'string' &&
    validTypes.includes(entry.type) &&
    typeof entry.content === 'string' &&
    entry.timestamp instanceof Date &&
    (entry.model === undefined || typeof entry.model === 'string') &&
    (entry.duration === undefined || typeof entry.duration === 'number')
  );
};

export const validateUserPreferences = (prefs: any): prefs is UserPreferences => {
  const validThemes = ['light', 'dark'];
  return (
    typeof prefs === 'object' &&
    typeof prefs.defaultModel === 'string' &&
    validThemes.includes(prefs.editorTheme) &&
    typeof prefs.fontSize === 'number' &&
    prefs.fontSize >= 8 &&
    prefs.fontSize <= 32 &&
    typeof prefs.autoSave === 'boolean' &&
    typeof prefs.showLineNumbers === 'boolean' &&
    typeof prefs.wordWrap === 'boolean' &&
    typeof prefs.minimap === 'boolean'
  );
};

// Type guards for error handling
export const isAppError = (error: any): error is AppError => {
  return (
    typeof error === 'object' &&
    typeof error.code === 'string' &&
    typeof error.message === 'string' &&
    error.timestamp instanceof Date
  );
};

// Utility functions for type conversion
export const createDefaultUserPreferences = (): UserPreferences => ({
  defaultModel: '',
  editorTheme: 'light',
  fontSize: 14,
  autoSave: true,
  showLineNumbers: true,
  wordWrap: false,
  minimap: true
});

export const createDefaultEditorSelection = (): EditorSelection => ({
  startLine: 1,
  startColumn: 1,
  endLine: 1,
  endColumn: 1,
  selectedText: ''
});

// Type assertion helpers
export const assertAIModel = (model: unknown): AIModel => {
  if (!validateAIModel(model)) {
    throw new Error('Invalid AI model object');
  }
  return model;
};

export const assertGenerateCodeRequest = (request: unknown): GenerateCodeRequest => {
  if (!validateGenerateCodeRequest(request)) {
    throw new Error('Invalid generate code request');
  }
  return request;
};