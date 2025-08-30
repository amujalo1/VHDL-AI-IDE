import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PromptInputPanel from '../PromptInputPanel';
import { AIModel } from '../../../types/ai';

const mockModels: AIModel[] = [
  {
    id: 'groq-llama',
    name: 'Llama 3.1 70B',
    provider: 'groq',
    isAvailable: true,
  },
  {
    id: 'openai-gpt4',
    name: 'GPT-4',
    provider: 'openai',
    isAvailable: true,
  },
];

describe('PromptInputPanel', () => {
  const defaultProps = {
    onGenerate: jest.fn(),
    isLoading: false,
    availableModels: mockModels,
    selectedModel: 'groq-llama',
    onModelChange: jest.fn(),
    prompt: '',
    onPromptChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all components', () => {
    render(<PromptInputPanel {...defaultProps} />);
    
    expect(screen.getByText('Generate VHDL Code')).toBeInTheDocument();
    expect(screen.getByText('AI Model')).toBeInTheDocument();
    expect(screen.getByText('VHDL Logic Description')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enter a prompt/ })).toBeInTheDocument();
  });

  it('shows tips section', () => {
    render(<PromptInputPanel {...defaultProps} />);
    
    expect(screen.getByText('Tips for better results:')).toBeInTheDocument();
    expect(screen.getByText(/Specify input and output signals clearly/)).toBeInTheDocument();
  });

  it('calls onGenerate when generate button is clicked with valid form', async () => {
    const user = userEvent.setup();
    const validPrompt = 'Create a 4-bit counter with enable signal';
    
    render(<PromptInputPanel {...defaultProps} prompt={validPrompt} />);
    
    const generateButton = screen.getByRole('button', { name: /Generate Code/ });
    await user.click(generateButton);
    
    expect(defaultProps.onGenerate).toHaveBeenCalledWith(validPrompt, 'groq-llama');
  });

  it('does not call onGenerate with invalid form', async () => {
    const user = userEvent.setup();
    
    render(<PromptInputPanel {...defaultProps} prompt="short" />);
    
    const generateButton = screen.getByRole('button');
    await user.click(generateButton);
    
    expect(defaultProps.onGenerate).not.toHaveBeenCalled();
  });

  it('calls onPromptChange when prompt input changes', async () => {
    const user = userEvent.setup();
    render(<PromptInputPanel {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'New prompt text');
    
    expect(defaultProps.onPromptChange).toHaveBeenCalledWith('New prompt text');
  });

  it('calls onModelChange when model is changed', async () => {
    const user = userEvent.setup();
    render(<PromptInputPanel {...defaultProps} />);
    
    // Open model dropdown
    const modelButton = screen.getByText('Llama 3.1 70B').closest('button');
    await user.click(modelButton!);
    
    // Select different model
    const gpt4Option = screen.getByText('GPT-4');
    await user.click(gpt4Option);
    
    expect(defaultProps.onModelChange).toHaveBeenCalledWith('openai-gpt4');
  });

  it('clears prompt when clear button is clicked', async () => {
    const user = userEvent.setup();
    render(<PromptInputPanel {...defaultProps} prompt="Some text to clear" />);
    
    const clearButton = screen.getByTitle('Clear input');
    await user.click(clearButton);
    
    expect(defaultProps.onPromptChange).toHaveBeenCalledWith('');
  });

  it('handles Ctrl+Enter keyboard shortcut', async () => {
    const user = userEvent.setup();
    const validPrompt = 'Create a 4-bit counter with enable signal';
    
    render(<PromptInputPanel {...defaultProps} prompt={validPrompt} />);
    
    // Focus on textarea and press Ctrl+Enter
    const textarea = screen.getByRole('textbox');
    await user.click(textarea);
    await user.keyboard('{Control>}{Enter}{/Control}');
    
    expect(defaultProps.onGenerate).toHaveBeenCalledWith(validPrompt, 'groq-llama');
  });

  it('handles Escape key to clear prompt', async () => {
    const user = userEvent.setup();
    render(<PromptInputPanel {...defaultProps} prompt="Text to clear" />);
    
    // Focus on textarea and press Escape
    const textarea = screen.getByRole('textbox');
    await user.click(textarea);
    await user.keyboard('{Escape}');
    
    expect(defaultProps.onPromptChange).toHaveBeenCalledWith('');
  });

  it('disables all inputs when disabled prop is true', () => {
    render(<PromptInputPanel {...defaultProps} disabled={true} />);
    
    const textarea = screen.getByRole('textbox');
    const modelButton = screen.getByText('Llama 3.1 70B').closest('button');
    const generateButton = screen.getByRole('button', { name: /Generate Code/ });
    
    expect(textarea).toBeDisabled();
    expect(modelButton).toBeDisabled();
    expect(generateButton).toBeDisabled();
  });

  it('disables all inputs when loading', () => {
    render(<PromptInputPanel {...defaultProps} isLoading={true} />);
    
    const textarea = screen.getByRole('textbox');
    const modelButton = screen.getByText('Llama 3.1 70B').closest('button');
    
    expect(textarea).toBeDisabled();
    expect(modelButton).toBeDisabled();
    expect(screen.getByText('Generating...')).toBeInTheDocument();
  });

  it('validates prompt length before generating', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
    
    render(<PromptInputPanel {...defaultProps} prompt="short" />);
    
    // Try to generate with short prompt
    const generateButton = screen.getByRole('button');
    await user.click(generateButton);
    
    expect(consoleSpy).toHaveBeenCalledWith('Prompt too short');
    expect(defaultProps.onGenerate).not.toHaveBeenCalled();
    
    consoleSpy.mockRestore();
  });

  it('validates model availability before generating', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
    
    const unavailableModels = [
      { ...mockModels[0], isAvailable: false }
    ];
    
    render(<PromptInputPanel 
      {...defaultProps} 
      availableModels={unavailableModels}
      prompt="Valid prompt with enough characters"
    />);
    
    const generateButton = screen.getByRole('button', { name: /Generate Code/ });
    await user.click(generateButton);
    
    expect(consoleSpy).toHaveBeenCalledWith('Selected model is not available');
    expect(defaultProps.onGenerate).not.toHaveBeenCalled();
    
    consoleSpy.mockRestore();
  });

  it('handles model change errors gracefully', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    const failingOnModelChange = jest.fn().mockRejectedValue(new Error('Model change failed'));
    
    render(<PromptInputPanel {...defaultProps} onModelChange={failingOnModelChange} />);
    
    // Open model dropdown
    const modelButton = screen.getByText('Llama 3.1 70B').closest('button');
    await user.click(modelButton!);
    
    // Select different model
    const gpt4Option = screen.getByText('GPT-4');
    await user.click(gpt4Option);
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to change model:', expect.any(Error));
    });
    
    consoleSpy.mockRestore();
  });

  it('shows proper placeholder text', () => {
    render(<PromptInputPanel {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('placeholder', expect.stringContaining('Create a 4-bit counter'));
  });
});