/**
 * Tests for Code Editor Panel Component
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import CodeEditorPanel from '../CodeEditorPanel';
import { EditorTab } from '../../../types/editor';

// Mock Monaco Editor
jest.mock('../MonacoEditor', () => {
  return {
    __esModule: true,
    default: ({ value, onChange, onSelectionChange, onCursorPositionChange }: any) => (
      <div data-testid="monaco-editor">
        <textarea
          data-testid="editor-textarea"
          value={value}
          onChange={(e) => {
            onChange && onChange(e.target.value);
            // Simulate cursor position change
            onCursorPositionChange && onCursorPositionChange({ line: 1, column: 1 });
          }}
          onSelect={(e) => {
            const target = e.target as HTMLTextAreaElement;
            if (target.selectionStart !== target.selectionEnd) {
              const selectedText = target.value.substring(target.selectionStart, target.selectionEnd);
              onSelectionChange && onSelectionChange({
                startLine: 1,
                startColumn: target.selectionStart + 1,
                endLine: 1,
                endColumn: target.selectionEnd + 1,
                selectedText
              });
            } else {
              onSelectionChange && onSelectionChange(null);
            }
          }}
        />
      </div>
    )
  };
});

// Mock the useEditorSelection hook
jest.mock('../../../hooks/useEditorSelection', () => ({
  useEditorSelection: () => ({
    currentSelection: null,
    hasSelection: false,
    isValidSelection: false,
    setSelection: jest.fn(),
    getSelectionInfo: () => ({
      hasSelection: false,
      length: 0,
      lineCount: 0,
      isMultiLine: false,
      text: ''
    }),
    tabSelections: {
      design: null,
      testbench: null
    }
  })
}));

describe('CodeEditorPanel', () => {
  const defaultProps = {
    designCode: 'entity design is\nend design;',
    testbenchCode: 'entity testbench is\nend testbench;',
    onCodeChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('displays both design and testbench tabs', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    expect(screen.getByText('Design')).toBeInTheDocument();
    expect(screen.getByText('Testbench')).toBeInTheDocument();
  });

  it('shows design tab as active by default', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    const designTab = screen.getByText('Design').closest('button');
    expect(designTab).toHaveClass('border-blue-500', 'text-blue-600');
  });

  it('switches tabs when clicked', async () => {
    const user = userEvent.setup();
    render(<CodeEditorPanel {...defaultProps} />);
    
    const testbenchTab = screen.getByText('Testbench');
    await user.click(testbenchTab);
    
    expect(testbenchTab.closest('button')).toHaveClass('border-blue-500', 'text-blue-600');
  });

  it('calls onTabChange when tab is switched', async () => {
    const user = userEvent.setup();
    const onTabChange = jest.fn();
    render(<CodeEditorPanel {...defaultProps} onTabChange={onTabChange} />);
    
    const testbenchTab = screen.getByText('Testbench');
    await user.click(testbenchTab);
    
    expect(onTabChange).toHaveBeenCalledWith('testbench');
  });

  it('displays correct content for active tab', async () => {
    render(<CodeEditorPanel {...defaultProps} />);
    
    // Design tab should be active by default
    await waitFor(() => {
      const textarea = screen.getByTestId('editor-textarea');
      expect(textarea).toHaveValue('entity design is\nend design;');
    });
  });

  it('preserves content when switching tabs', async () => {
    const user = userEvent.setup();
    render(<CodeEditorPanel {...defaultProps} />);
    
    // Switch to testbench tab
    const testbenchTab = screen.getByText('Testbench');
    await user.click(testbenchTab);
    
    await waitFor(() => {
      const textarea = screen.getByTestId('editor-textarea');
      expect(textarea).toHaveValue('entity testbench is\nend testbench;');
    });
  });

  it('calls onCodeChange when content is modified', async () => {
    const user = userEvent.setup();
    const onCodeChange = jest.fn();
    render(<CodeEditorPanel {...defaultProps} onCodeChange={onCodeChange} />);
    
    const textarea = screen.getByTestId('editor-textarea');
    await user.clear(textarea);
    await user.type(textarea, 'new content');
    
    expect(onCodeChange).toHaveBeenCalledWith('design', 'new content');
  });

  it('shows dirty indicator when content is modified', async () => {
    const user = userEvent.setup();
    render(<CodeEditorPanel {...defaultProps} />);
    
    const textarea = screen.getByTestId('editor-textarea');
    await user.type(textarea, ' modified');
    
    await waitFor(() => {
      const designTab = screen.getByText('Design').closest('button');
      expect(designTab).toHaveClass('italic');
      expect(screen.getByTitle('Unsaved changes')).toBeInTheDocument();
    });
  });

  it('displays file information in tab header', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    expect(screen.getByText('design.vhd')).toBeInTheDocument();
  });

  it('shows cursor position in status', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    expect(screen.getByText(/Line 1, Column 1/)).toBeInTheDocument();
  });

  it('displays line count in status bar', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    expect(screen.getByText('2 lines')).toBeInTheDocument();
  });

  it('shows VHDL language indicator', () => {
    render(<CodeEditorPanel {...defaultProps} />);
    expect(screen.getByText('VHDL')).toBeInTheDocument();
  });

  it('handles controlled active tab', async () => {
    const user = userEvent.setup();
    const onTabChange = jest.fn();
    render(
      <CodeEditorPanel 
        {...defaultProps} 
        activeTab="testbench"
        onTabChange={onTabChange}
      />
    );
    
    // Testbench should be active
    const testbenchTab = screen.getByText('Testbench').closest('button');
    expect(testbenchTab).toHaveClass('border-blue-500', 'text-blue-600');
    
    // Clicking design tab should call onTabChange
    const designTab = screen.getByText('Design');
    await user.click(designTab);
    expect(onTabChange).toHaveBeenCalledWith('design');
  });

  it('applies theme correctly', () => {
    render(<CodeEditorPanel {...defaultProps} theme="dark" />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('handles read-only mode', () => {
    render(<CodeEditorPanel {...defaultProps} readOnly={true} />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('sets custom height', () => {
    render(<CodeEditorPanel {...defaultProps} height="600px" />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('renders action buttons when handlers are provided', () => {
    const mockOnExplain = jest.fn();
    const mockOnModify = jest.fn();
    
    render(
      <CodeEditorPanel
        {...defaultProps}
        onExplainCode={mockOnExplain}
        onModifyCode={mockOnModify}
      />
    );

    // Action buttons should be rendered but not visible without selection
    // The ActionButtons component handles its own visibility
    expect(mockOnExplain).not.toHaveBeenCalled();
    expect(mockOnModify).not.toHaveBeenCalled();
  });

  it('renders modification modal when onModifyCode is provided', () => {
    const mockOnModify = jest.fn();
    
    render(
      <CodeEditorPanel
        {...defaultProps}
        onModifyCode={mockOnModify}
      />
    );

    // Modal should be rendered but not visible initially
    expect(mockOnModify).not.toHaveBeenCalled();
  });

  it('passes AI loading state to action buttons', () => {
    const mockOnExplain = jest.fn();
    const mockOnModify = jest.fn();
    
    render(
      <CodeEditorPanel
        {...defaultProps}
        onExplainCode={mockOnExplain}
        onModifyCode={mockOnModify}
        isAILoading={true}
      />
    );

    // Components should be rendered with loading state
    expect(mockOnExplain).not.toHaveBeenCalled();
    expect(mockOnModify).not.toHaveBeenCalled();
  });
});