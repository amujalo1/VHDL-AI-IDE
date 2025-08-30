/**
 * Editor-related types for Monaco Editor integration and code management
 */

// Editor Selection Types
export interface EditorSelection {
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  selectedText: string;
}

// Editor Tab Types
export type EditorTab = 'design' | 'testbench';

export interface EditorTabInfo {
  id: EditorTab;
  label: string;
  filename: string;
  content: string;
  isDirty: boolean;
  cursorPosition?: EditorPosition;
}

export interface EditorPosition {
  line: number;
  column: number;
}

// Editor Configuration
export interface EditorConfig {
  theme: 'light' | 'dark';
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  minimap: boolean;
  autoIndent: boolean;
  bracketMatching: boolean;
}

// VHDL Language Configuration
export interface VHDLLanguageConfig {
  keywords: string[];
  operators: string[];
  symbols: RegExp;
  tokenizer: Record<string, any>;
}

// Code History Types
export interface CodeHistoryEntry {
  id: string;
  timestamp: Date;
  action: 'generate' | 'modify' | 'manual_edit';
  prompt?: string;
  model?: string;
  designCode: string;
  testbenchCode: string;
  description: string;
}

// Editor Event Types
export interface EditorChangeEvent {
  tab: EditorTab;
  content: string;
  isDirty: boolean;
}

export interface EditorSelectionChangeEvent {
  tab: EditorTab;
  selection: EditorSelection | null;
  hasSelection: boolean;
}