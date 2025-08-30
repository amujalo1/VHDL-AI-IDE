/**
 * Tests for useEditorSelection hook
 */

import { renderHook, act } from '@testing-library/react';
import { useEditorSelection } from '../useEditorSelection';
import { EditorSelection } from '../../types/editor';

describe('useEditorSelection', () => {
  const mockSelection: EditorSelection = {
    startLine: 1,
    startColumn: 1,
    endLine: 1,
    endColumn: 10,
    selectedText: 'test code'
  };

  it('initializes with no selection', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    expect(result.current.currentSelection).toBeNull();
    expect(result.current.hasSelection).toBe(false);
    expect(result.current.isValidSelection).toBe(false);
    expect(result.current.currentTab).toBe('design');
  });

  it('sets selection correctly', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    act(() => {
      result.current.setSelection(mockSelection, 'design');
    });
    
    expect(result.current.currentSelection).toEqual(mockSelection);
    expect(result.current.hasSelection).toBe(true);
    expect(result.current.isValidSelection).toBe(true);
    expect(result.current.currentTab).toBe('design');
  });

  it('validates selection based on length constraints', () => {
    const { result } = renderHook(() => 
      useEditorSelection({ minSelectionLength: 5, maxSelectionLength: 100 })
    );
    
    // Valid selection
    act(() => {
      result.current.setSelection(mockSelection, 'design');
    });
    expect(result.current.isValidSelection).toBe(true);
    
    // Too short selection
    const shortSelection: EditorSelection = {
      ...mockSelection,
      selectedText: 'hi'
    };
    act(() => {
      result.current.setSelection(shortSelection, 'design');
    });
    expect(result.current.isValidSelection).toBe(false);
    
    // Too long selection
    const longSelection: EditorSelection = {
      ...mockSelection,
      selectedText: 'a'.repeat(200)
    };
    act(() => {
      result.current.setSelection(longSelection, 'design');
    });
    expect(result.current.isValidSelection).toBe(false);
  });

  it('rejects whitespace-only selections', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    const whitespaceSelection: EditorSelection = {
      ...mockSelection,
      selectedText: '   \n\t  '
    };
    
    act(() => {
      result.current.setSelection(whitespaceSelection, 'design');
    });
    
    expect(result.current.isValidSelection).toBe(false);
  });

  it('clears selection correctly', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    // Set selection first
    act(() => {
      result.current.setSelection(mockSelection, 'design');
    });
    expect(result.current.hasSelection).toBe(true);
    
    // Clear selection
    act(() => {
      result.current.clearSelection();
    });
    expect(result.current.hasSelection).toBe(false);
    expect(result.current.currentSelection).toBeNull();
  });

  it('tracks tab-specific selections', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    const designSelection: EditorSelection = {
      ...mockSelection,
      selectedText: 'design code'
    };
    
    const testbenchSelection: EditorSelection = {
      ...mockSelection,
      selectedText: 'testbench code'
    };
    
    // Set design selection
    act(() => {
      result.current.setSelection(designSelection, 'design');
    });
    expect(result.current.tabSelections.design).toEqual(designSelection);
    expect(result.current.tabSelections.testbench).toBeNull();
    
    // Set testbench selection
    act(() => {
      result.current.setSelection(testbenchSelection, 'testbench');
    });
    expect(result.current.tabSelections.design).toEqual(designSelection);
    expect(result.current.tabSelections.testbench).toEqual(testbenchSelection);
  });

  it('maintains selection history', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    const selection1: EditorSelection = {
      ...mockSelection,
      selectedText: 'first selection'
    };
    
    const selection2: EditorSelection = {
      ...mockSelection,
      selectedText: 'second selection'
    };
    
    // Add first selection
    act(() => {
      result.current.setSelection(selection1, 'design');
    });
    expect(result.current.selectionHistory).toHaveLength(1);
    expect(result.current.selectionHistory[0].selection).toEqual(selection1);
    
    // Add second selection
    act(() => {
      result.current.setSelection(selection2, 'testbench');
    });
    expect(result.current.selectionHistory).toHaveLength(2);
    expect(result.current.selectionHistory[0].selection).toEqual(selection2);
    expect(result.current.selectionHistory[1].selection).toEqual(selection1);
  });

  it('limits selection history to 10 entries', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    // Add 15 selections
    for (let i = 0; i < 15; i++) {
      const selection: EditorSelection = {
        ...mockSelection,
        selectedText: `selection ${i}`
      };
      
      act(() => {
        result.current.setSelection(selection, 'design');
      });
    }
    
    expect(result.current.selectionHistory).toHaveLength(10);
    expect(result.current.selectionHistory[0].selection.selectedText).toBe('selection 14');
    expect(result.current.selectionHistory[9].selection.selectedText).toBe('selection 5');
  });

  it('provides detailed selection information', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    // No selection
    expect(result.current.getSelectionInfo()).toEqual({
      hasSelection: false,
      length: 0,
      lineCount: 0,
      isMultiLine: false,
      text: ''
    });
    
    // Single line selection
    act(() => {
      result.current.setSelection(mockSelection, 'design');
    });
    expect(result.current.getSelectionInfo()).toEqual({
      hasSelection: true,
      length: 9,
      lineCount: 1,
      isMultiLine: false,
      text: 'test code'
    });
    
    // Multi-line selection
    const multiLineSelection: EditorSelection = {
      startLine: 1,
      startColumn: 1,
      endLine: 3,
      endColumn: 5,
      selectedText: 'line 1\nline 2\nline'
    };
    
    act(() => {
      result.current.setSelection(multiLineSelection, 'design');
    });
    expect(result.current.getSelectionInfo()).toEqual({
      hasSelection: true,
      length: 19,
      lineCount: 3,
      isMultiLine: true,
      text: 'line 1\nline 2\nline'
    });
  });

  it('calls onSelectionChange callback', () => {
    const onSelectionChange = jest.fn();
    const { result } = renderHook(() => 
      useEditorSelection({ onSelectionChange })
    );
    
    act(() => {
      result.current.setSelection(mockSelection, 'design');
    });
    
    expect(onSelectionChange).toHaveBeenCalledWith(mockSelection, 'design');
  });

  it('does not add invalid selections to history', () => {
    const { result } = renderHook(() => useEditorSelection());
    
    const invalidSelection: EditorSelection = {
      ...mockSelection,
      selectedText: '  ' // Only whitespace
    };
    
    act(() => {
      result.current.setSelection(invalidSelection, 'design');
    });
    
    expect(result.current.selectionHistory).toHaveLength(0);
  });
});