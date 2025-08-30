/**
 * Editor Components Export Index
 * Provides centralized exports for all editor-related components
 */

export { default as MonacoEditor } from './MonacoEditor';
export { default as CodeEditorPanel } from './CodeEditorPanel';
export { 
  vhdlLanguageConfig, 
  vhdlLanguageConfiguration, 
  vhdlTheme, 
  vhdlDarkTheme 
} from './vhdlLanguage';

// Re-export types for convenience
export type {
  EditorTab,
  EditorSelection,
  EditorPosition,
  EditorTabInfo,
  EditorConfig,
  VHDLLanguageConfig,
  CodeHistoryEntry,
  EditorChangeEvent,
  EditorSelectionChangeEvent
} from '../../types/editor';