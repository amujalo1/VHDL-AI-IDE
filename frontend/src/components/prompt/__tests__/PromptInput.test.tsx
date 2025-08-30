import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PromptInput from '../PromptInput';

describe('PromptInput', () => {
  const defaultProps = {
    value: '',
    onChange: jest.fn(),
    onClear: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with default props', () => {
    render(<PromptInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveAttribute('placeholder', 'Describe the VHDL logic you want to generate...');
  });

  it('displays character count', () => {
    render(<PromptInput {...defaultProps} value="Hello world" />);
    
    expect(screen.getByText('11/5000')).toBeInTheDocument();
  });

  it('calls onChange when text is entered', async () => {
    const user = userEvent.setup();
    render(<PromptInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'Test input');
    
    expect(defaultProps.onChange).toHaveBeenCalledWith('Test input');
  });

  it('shows validation error for text below minimum length', () => {
    render(<PromptInput {...defaultProps} value="short" minLength={10} />);
    
    expect(screen.getByText('Minimum 10 characters required')).toBeInTheDocument();
  });

  it('shows validation error for text above maximum length', async () => {
    const user = userEvent.setup();
    const longText = 'a'.repeat(101);
    
    render(<PromptInput {...defaultProps} maxLength={100} />);
    
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, longText);
    
    expect(screen.getByText('Maximum 100 characters allowed')).toBeInTheDocument();
  });

  it('shows clear button when there is text', () => {
    render(<PromptInput {...defaultProps} value="Some text" />);
    
    const clearButton = screen.getByTitle('Clear input');
    expect(clearButton).toBeInTheDocument();
  });

  it('calls onClear when clear button is clicked', async () => {
    const user = userEvent.setup();
    render(<PromptInput {...defaultProps} value="Some text" />);
    
    const clearButton = screen.getByTitle('Clear input');
    await user.click(clearButton);
    
    expect(defaultProps.onClear).toHaveBeenCalled();
  });

  it('does not show clear button when disabled', () => {
    render(<PromptInput {...defaultProps} value="Some text" disabled />);
    
    const clearButton = screen.queryByTitle('Clear input');
    expect(clearButton).not.toBeInTheDocument();
  });

  it('disables textarea when disabled prop is true', () => {
    render(<PromptInput {...defaultProps} disabled />);
    
    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
  });

  it('applies custom className', () => {
    render(<PromptInput {...defaultProps} className="custom-class" />);
    
    const container = screen.getByRole('textbox').closest('.prompt-input-container');
    expect(container).toHaveClass('custom-class');
  });

  it('shows helper text', () => {
    render(<PromptInput {...defaultProps} />);
    
    expect(screen.getByText(/Describe your VHDL logic in natural language/)).toBeInTheDocument();
    expect(screen.getByText(/Ctrl\+Enter/)).toBeInTheDocument();
  });

  it('handles Ctrl+Enter keydown', async () => {
    const user = userEvent.setup();
    render(<PromptInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'Test');
    await user.keyboard('{Control>}{Enter}{/Control}');
    
    // The component should prevent default behavior
    // This is mainly for parent components to handle
    expect(textarea).toHaveFocus();
  });

  it('updates character count color when approaching limit', () => {
    const maxLength = 100;
    const nearLimitText = 'a'.repeat(91); // 91% of limit
    
    render(<PromptInput {...defaultProps} value={nearLimitText} maxLength={maxLength} />);
    
    const characterCount = screen.getByText(`${nearLimitText.length}/${maxLength}`);
    expect(characterCount).toHaveClass('text-orange-500');
  });

  it('updates character count color when over limit', () => {
    const maxLength = 100;
    const overLimitText = 'a'.repeat(101);
    
    render(<PromptInput {...defaultProps} value={overLimitText} maxLength={maxLength} />);
    
    const characterCount = screen.getByText(`${overLimitText.length}/${maxLength}`);
    expect(characterCount).toHaveClass('text-red-500');
  });

  it('auto-resizes textarea height', async () => {
    const user = userEvent.setup();
    render(<PromptInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    const initialHeight = textarea.style.height;
    
    // Add multiple lines of text
    await user.type(textarea, 'Line 1\nLine 2\nLine 3\nLine 4\nLine 5');
    
    // Height should have changed (auto-resize)
    await waitFor(() => {
      expect(textarea.style.height).not.toBe(initialHeight);
    });
  });
});