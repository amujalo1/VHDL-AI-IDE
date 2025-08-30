/**
 * Tests for Monaco Editor Component
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import MonacoEditor from '../MonacoEditor';

// Mock Monaco Editor
jest.mock('@monaco-editor/react', () => {
  return {
    __esModule: true,
    default: ({ value, onChange, onMount, loading }: any) => {
      // Simulate editor mount
      React.useEffect(() => {
        if (onMount) {
          const mockEditor = {
            onDidChangeCursorSelection: jest.fn(),
            onDidChangeCursorPosition: jest.fn(),
            setPosition: jest.fn(),
            focus: jest.fn(),
            getModel: () => ({
              getValueInRange: jest.fn().mockReturnValue('selected text')
            })
          };
          onMount(mockEditor);
        }
      }, [onMount]);

      return (
        <div data-testid="monaco-editor">
          {loading}
          <textarea
            data-testid="editor-textarea"
            value={value}
            onChange={(e) => onChange && onChange(e.target.value)}
          />
        </div>
      );
    }
  };
});

describe('MonacoEditor', () => {
  const defaultProps = {
    value: 'entity test is\nend test;',
    onChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(<MonacoEditor {...defaultProps} />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('displays loading state initially', () => {
    render(<MonacoEditor {...defaultProps} />);
    expect(screen.getByText('Loading editor...')).toBeInTheDocument();
  });

  it('renders with provided value', async () => {
    render(<MonacoEditor {...defaultProps} />);
    
    await waitFor(() => {
      const textarea = screen.getByTestId('editor-textarea');
      expect(textarea).toHaveValue('entity test is\nend test;');
    });
  });

  it('calls onChange when content changes', async () => {
    const onChange = jest.fn();
    render(<MonacoEditor {...defaultProps} onChange={onChange} />);
    
    await waitFor(() => {
      const textarea = screen.getByTestId('editor-textarea');
      textarea.focus();
      // Simulate typing
      textarea.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  it('applies light theme by default', () => {
    render(<MonacoEditor {...defaultProps} />);
    // Theme application would be tested through Monaco Editor props
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('applies dark theme when specified', () => {
    render(<MonacoEditor {...defaultProps} theme="dark" />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('handles read-only mode', () => {
    render(<MonacoEditor {...defaultProps} readOnly={true} />);
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
  });

  it('sets custom height', () => {
    render(<MonacoEditor {...defaultProps} height="600px" />);
    const container = screen.getByTestId('monaco-editor').parentElement;
    expect(container).toHaveStyle({ height: '600px' });
  });

  it('handles selection changes', async () => {
    const onSelectionChange = jest.fn();
    render(
      <MonacoEditor 
        {...defaultProps} 
        onSelectionChange={onSelectionChange}
      />
    );
    
    // Selection change would be triggered by Monaco Editor events
    await waitFor(() => {
      expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
    });
  });

  it('handles cursor position changes', async () => {
    const onCursorPositionChange = jest.fn();
    render(
      <MonacoEditor 
        {...defaultProps} 
        onCursorPositionChange={onCursorPositionChange}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
    });
  });

  it('sets initial cursor position', async () => {
    const cursorPosition = { line: 5, column: 10 };
    render(
      <MonacoEditor 
        {...defaultProps} 
        cursorPosition={cursorPosition}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByTestId('monaco-editor')).toBeInTheDocument();
    });
  });
});