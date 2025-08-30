/**
 * Monaco Editor Component with VHDL syntax support
 * Provides a professional code editing experience with syntax highlighting,
 * line numbers, bracket matching, and auto-indentation
 */

import React, { useRef, useEffect, useCallback } from 'react';
import Editor, { OnMount, OnChange } from '@monaco-editor/react';
import { editor, languages } from 'monaco-editor';
import { 
  vhdlLanguageConfig, 
  vhdlLanguageConfiguration, 
  vhdlTheme, 
  vhdlDarkTheme 
} from './vhdlLanguage';
import { EditorSelection, EditorPosition } from '../../types/editor';

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSelectionChange?: (selection: EditorSelection | null) => void;
  theme?: 'light' | 'dark';
  readOnly?: boolean;
  height?: string;
  language?: string;
  options?: editor.IStandaloneEditorConstructionOptions;
  cursorPosition?: EditorPosition;
  onCursorPositionChange?: (position: EditorPosition) => void;
}

const MonacoEditor: React.FC<MonacoEditorProps> = ({
  value,
  onChange,
  onSelectionChange,
  theme = 'light',
  readOnly = false,
  height = '400px',
  language = 'vhdl',
  options = {},
  cursorPosition,
  onCursorPositionChange
}) => {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const isLanguageRegistered = useRef(false);

  // Register VHDL language and themes
  const registerVHDLLanguage = useCallback(() => {
    if (isLanguageRegistered.current) return;

    // Register the VHDL language
    languages.register({ id: 'vhdl' });
    
    // Set the language configuration
    languages.setLanguageConfiguration('vhdl', vhdlLanguageConfiguration);
    
    // Set the tokenizer
    languages.setMonarchTokensProvider('vhdl', vhdlLanguageConfig);
    
    // Define themes
    editor.defineTheme('vhdl-light', vhdlTheme);
    editor.defineTheme('vhdl-dark', vhdlDarkTheme);
    
    isLanguageRegistered.current = true;
  }, []);

  // Handle editor mount
  const handleEditorDidMount: OnMount = useCallback((editorInstance) => {
    editorRef.current = editorInstance;
    
    // Register VHDL language support
    registerVHDLLanguage();
    
    // Set up selection change listener
    if (onSelectionChange) {
      editorInstance.onDidChangeCursorSelection((e) => {
        const selection = e.selection;
        const model = editorInstance.getModel();
        
        if (model && !selection.isEmpty()) {
          const selectedText = model.getValueInRange(selection);
          const selectionData: EditorSelection = {
            startLine: selection.startLineNumber,
            startColumn: selection.startColumn,
            endLine: selection.endLineNumber,
            endColumn: selection.endColumn,
            selectedText
          };
          onSelectionChange(selectionData);
        } else {
          onSelectionChange(null);
        }
      });
    }
    
    // Set up cursor position change listener
    if (onCursorPositionChange) {
      editorInstance.onDidChangeCursorPosition((e) => {
        onCursorPositionChange({
          line: e.position.lineNumber,
          column: e.position.column
        });
      });
    }
    
    // Set initial cursor position if provided
    if (cursorPosition) {
      editorInstance.setPosition({
        lineNumber: cursorPosition.line,
        column: cursorPosition.column
      });
    }
    
    // Focus the editor
    editorInstance.focus();
  }, [onSelectionChange, onCursorPositionChange, cursorPosition, registerVHDLLanguage]);

  // Handle content changes
  const handleEditorChange: OnChange = useCallback((value) => {
    if (value !== undefined) {
      onChange(value);
    }
  }, [onChange]);

  // Update cursor position when prop changes
  useEffect(() => {
    if (editorRef.current && cursorPosition) {
      editorRef.current.setPosition({
        lineNumber: cursorPosition.line,
        column: cursorPosition.column
      });
    }
  }, [cursorPosition]);

  // Default editor options
  const defaultOptions: editor.IStandaloneEditorConstructionOptions = {
    selectOnLineNumbers: true,
    roundedSelection: false,
    readOnly,
    cursorStyle: 'line',
    automaticLayout: true,
    lineNumbers: 'on',
    glyphMargin: true,
    folding: true,
    lineDecorationsWidth: 10,
    lineNumbersMinChars: 3,
    minimap: {
      enabled: true,
      side: 'right'
    },
    scrollBeyondLastLine: false,
    wordWrap: 'off',
    fontSize: 14,
    fontFamily: 'Consolas, "Courier New", monospace',
    tabSize: 2,
    insertSpaces: true,
    detectIndentation: false,
    renderWhitespace: 'selection',
    renderControlCharacters: false,
    renderIndentGuides: true,
    highlightActiveIndentGuide: true,
    bracketPairColorization: {
      enabled: true
    },
    guides: {
      bracketPairs: true,
      indentation: true
    },
    suggest: {
      showKeywords: true,
      showSnippets: true,
      showFunctions: true,
      showConstructors: true,
      showFields: true,
      showVariables: true,
      showClasses: true,
      showStructs: true,
      showInterfaces: true,
      showModules: true,
      showProperties: true,
      showEvents: true,
      showOperators: true,
      showUnits: true,
      showValues: true,
      showConstants: true,
      showEnums: true,
      showEnumMembers: true,
      showColors: true,
      showFiles: true,
      showReferences: true,
      showFolders: true,
      showTypeParameters: true,
      showUsers: true,
      showIssues: true
    },
    quickSuggestions: {
      other: true,
      comments: false,
      strings: false
    },
    parameterHints: {
      enabled: true
    },
    autoIndent: 'full',
    formatOnPaste: true,
    formatOnType: true,
    ...options
  };

  return (
    <div className="monaco-editor-container" style={{ height }}>
      <Editor
        height={height}
        language={language}
        value={value}
        theme={theme === 'dark' ? 'vhdl-dark' : 'vhdl-light'}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        options={defaultOptions}
        loading={
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Loading editor...</span>
          </div>
        }
      />
    </div>
  );
};

export default MonacoEditor;