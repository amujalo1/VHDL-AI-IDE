/**
 * Hook for managing editor selections and highlighting features
 * Provides selection detection, tracking, and validation for AI operations
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { EditorSelection, EditorTab } from '../types/editor';

interface UseEditorSelectionOptions {
  onSelectionChange?: (selection: EditorSelection | null, tab: EditorTab) => void;
  minSelectionLength?: number;
  maxSelectionLength?: number;
}

interface UseEditorSelectionReturn {
  // Current selection state
  currentSelection: EditorSelection | null;
  currentTab: EditorTab;
  hasSelection: boolean;
  isValidSelection: boolean;
  
  // Selection management
  setSelection: (selection: EditorSelection | null, tab: EditorTab) => void;
  clearSelection: () => void;
  
  // Selection validation
  validateSelection: (selection: EditorSelection | null) => boolean;
  getSelectionInfo: () => {
    hasSelection: boolean;
    length: number;
    lineCount: number;
    isMultiLine: boolean;
    text: string;
  };
  
  // Selection history
  selectionHistory: Array<{
    selection: EditorSelection;
    tab: EditorTab;
    timestamp: Date;
  }>;
  
  // Tab-specific selections
  tabSelections: Record<EditorTab, EditorSelection | null>;
}

export const useEditorSelection = (
  options: UseEditorSelectionOptions = {}
): UseEditorSelectionReturn => {
  const {
    onSelectionChange,
    minSelectionLength = 1,
    maxSelectionLength = 10000
  } = options;

  // Current selection state
  const [currentSelection, setCurrentSelection] = useState<EditorSelection | null>(null);
  const [currentTab, setCurrentTab] = useState<EditorTab>('design');
  
  // Tab-specific selections
  const [tabSelections, setTabSelections] = useState<Record<EditorTab, EditorSelection | null>>({
    design: null,
    testbench: null
  });
  
  // Selection history
  const [selectionHistory, setSelectionHistory] = useState<Array<{
    selection: EditorSelection;
    tab: EditorTab;
    timestamp: Date;
  }>>([]);
  
  // Refs for tracking
  const lastSelectionRef = useRef<EditorSelection | null>(null);
  const lastTabRef = useRef<EditorTab>('design');

  // Validate selection based on criteria
  const validateSelection = useCallback((selection: EditorSelection | null): boolean => {
    if (!selection) return false;
    
    const { selectedText } = selection;
    const length = selectedText.length;
    
    // Check length constraints
    if (length < minSelectionLength || length > maxSelectionLength) {
      return false;
    }
    
    // Check if selection contains meaningful content (not just whitespace)
    if (selectedText.trim().length === 0) {
      return false;
    }
    
    // Additional VHDL-specific validation could go here
    // For example, checking if selection contains complete statements
    
    return true;
  }, [minSelectionLength, maxSelectionLength]);

  // Set selection with validation and history tracking
  const setSelection = useCallback((selection: EditorSelection | null, tab: EditorTab) => {
    // Update current state
    setCurrentSelection(selection);
    setCurrentTab(tab);
    
    // Update tab-specific selections
    setTabSelections(prev => ({
      ...prev,
      [tab]: selection
    }));
    
    // Add to history if it's a valid selection
    if (selection && validateSelection(selection)) {
      setSelectionHistory(prev => {
        const newEntry = {
          selection,
          tab,
          timestamp: new Date()
        };
        
        // Keep only last 10 selections
        const updatedHistory = [newEntry, ...prev].slice(0, 10);
        return updatedHistory;
      });
    }
    
    // Update refs
    lastSelectionRef.current = selection;
    lastTabRef.current = tab;
    
    // Call external handler
    if (onSelectionChange) {
      onSelectionChange(selection, tab);
    }
  }, [validateSelection, onSelectionChange]);

  // Clear current selection
  const clearSelection = useCallback(() => {
    setSelection(null, currentTab);
  }, [setSelection, currentTab]);

  // Get detailed selection information
  const getSelectionInfo = useCallback(() => {
    if (!currentSelection) {
      return {
        hasSelection: false,
        length: 0,
        lineCount: 0,
        isMultiLine: false,
        text: ''
      };
    }
    
    const { selectedText, startLine, endLine } = currentSelection;
    const lineCount = endLine - startLine + 1;
    const isMultiLine = lineCount > 1;
    
    return {
      hasSelection: true,
      length: selectedText.length,
      lineCount,
      isMultiLine,
      text: selectedText
    };
  }, [currentSelection]);

  // Computed values
  const hasSelection = currentSelection !== null;
  const isValidSelection = validateSelection(currentSelection);

  // Effect to handle selection changes
  useEffect(() => {
    // Any side effects when selection changes can go here
    // For example, updating UI state, triggering analytics, etc.
  }, [currentSelection, currentTab]);

  return {
    // Current selection state
    currentSelection,
    currentTab,
    hasSelection,
    isValidSelection,
    
    // Selection management
    setSelection,
    clearSelection,
    
    // Selection validation
    validateSelection,
    getSelectionInfo,
    
    // Selection history
    selectionHistory,
    
    // Tab-specific selections
    tabSelections
  };
};