/**
 * Component prop interfaces for all major UI components
 */

import { ReactNode } from 'react';
import { AIModel, AIOperation } from './ai';
import { EditorTab, EditorSelection, EditorTabInfo, CodeHistoryEntry } from './editor';
import { OutputEntry } from './output';

// Main Layout Component Props
export interface MainLayoutProps {
  children: ReactNode;
  className?: string;
}

// Prompt Input Panel Props
export interface PromptInputPanelProps {
  onGenerate: (prompt: string, model: string) => void;
  isLoading: boolean;
  availableModels: AIModel[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  prompt: string;
  onPromptChange: (prompt: string) => void;
  disabled?: boolean;
}

// AI Model Selector Props
export interface AIModelSelectorProps {
  models: AIModel[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  disabled?: boolean;
  showStatus?: boolean;
}

// Code Editor Panel Props
export interface CodeEditorPanelProps {
  tabs: EditorTabInfo[];
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  onCodeChange: (tab: EditorTab, code: string) => void;
  onSelectionChange: (selection: EditorSelection | null) => void;
  isLoading?: boolean;
  readOnly?: boolean;
}

// Monaco Editor Wrapper Props
export interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSelectionChange: (selection: EditorSelection | null) => void;
  language: string;
  theme: 'light' | 'dark';
  readOnly?: boolean;
  height?: string;
  options?: Record<string, any>;
}

// Output Panel Props
export interface OutputPanelProps {
  outputs: OutputEntry[];
  isLoading: boolean;
  onClear: () => void;
  onCopyOutput: (outputId: string) => void;
  maxHeight?: string;
}

// Action Buttons Props
export interface ActionButtonsProps {
  hasSelection: boolean;
  selectedText: string;
  onExplain: () => void;
  onModify: () => void;
  isLoading: boolean;
  disabled?: boolean;
  position?: { x: number; y: number };
}

// Modification Modal Props
export interface ModificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (instructions: string) => void;
  selectedCode: string;
  isLoading: boolean;
}

// Loading Spinner Props
export interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  className?: string;
}

// Error Boundary Props
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
}

// Toast Notification Props
export interface ToastProps {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
  onClose: (id: string) => void;
}

// Code History Panel Props
export interface CodeHistoryPanelProps {
  history: CodeHistoryEntry[];
  onRestore: (entry: CodeHistoryEntry) => void;
  onClear: () => void;
  isVisible: boolean;
  onToggle: () => void;
}

// Settings Panel Props
export interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: UserPreferences) => void;
  currentSettings: UserPreferences;
}

// User Preferences Interface
export interface UserPreferences {
  defaultModel: string;
  editorTheme: string;
  fontSize: number;
  autoSave: boolean;
  showLineNumbers: boolean;
  wordWrap: boolean;
  minimap: boolean;
  lineNumbers: boolean;
  bracketMatching: boolean;
  autoIndent: boolean;
  tabSize: number;
  insertSpaces: boolean;
  notifications: {
    enabled: boolean;
    position: string;
    duration: number;
  };
  privacy: {
    analytics: boolean;
    crashReporting: boolean;
  };
}

// Button Props
export interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
}

// Input Props
export interface InputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  label?: string;
  required?: boolean;
  maxLength?: number;
  className?: string;
}

// Textarea Props
export interface TextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  label?: string;
  required?: boolean;
  maxLength?: number;
  rows?: number;
  autoResize?: boolean;
  className?: string;
}

// Prompt Input Props
export interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder?: string;
  maxLength?: number;
  minLength?: number;
  disabled?: boolean;
  className?: string;
}