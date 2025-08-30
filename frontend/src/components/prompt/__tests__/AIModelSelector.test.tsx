import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AIModelSelector from '../AIModelSelector';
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
  {
    id: 'claude-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'claude',
    isAvailable: false,
  },
  {
    id: 'grok-beta',
    name: 'Grok Beta',
    provider: 'grok',
    isAvailable: true,
  },
];

describe('AIModelSelector', () => {
  const defaultProps = {
    models: mockModels,
    selectedModel: 'groq-llama',
    onModelChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with selected model', () => {
    render(<AIModelSelector {...defaultProps} />);
    
    expect(screen.getByText('AI Model')).toBeInTheDocument();
    expect(screen.getByText('Llama 3.1 70B')).toBeInTheDocument();
    expect(screen.getByText('groq')).toBeInTheDocument();
  });

  it('shows status indicators when showStatus is true', () => {
    render(<AIModelSelector {...defaultProps} showStatus={true} />);
    
    // Should show green dot for available model
    const statusIcon = screen.getByTitle('Available');
    expect(statusIcon).toBeInTheDocument();
  });

  it('opens dropdown when clicked', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Should show all models in dropdown
    expect(screen.getByText('GPT-4')).toBeInTheDocument();
    expect(screen.getByText('Claude 3.5 Sonnet')).toBeInTheDocument();
    expect(screen.getByText('Grok Beta')).toBeInTheDocument();
  });

  it('calls onModelChange when a different model is selected', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Click on GPT-4
    const gpt4Option = screen.getByText('GPT-4');
    await user.click(gpt4Option);
    
    expect(defaultProps.onModelChange).toHaveBeenCalledWith('openai-gpt4');
  });

  it('does not call onModelChange when same model is selected', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Click on currently selected model
    const llamaOption = screen.getByText('Llama 3.1 70B');
    await user.click(llamaOption);
    
    expect(defaultProps.onModelChange).not.toHaveBeenCalled();
  });

  it('shows unavailable models as disabled', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Claude should be shown as unavailable
    const claudeOption = screen.getByText('Claude 3.5 Sonnet').closest('button');
    expect(claudeOption).toBeDisabled();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });

  it('shows correct provider colors', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Check provider badges have correct colors
    const groqBadge = screen.getAllByText('groq')[1]; // Second one is in dropdown
    expect(groqBadge).toHaveClass('bg-orange-100', 'text-orange-800');
    
    const openAIBadge = screen.getByText('openai');
    expect(openAIBadge).toHaveClass('bg-green-100', 'text-green-800');
  });

  it('closes dropdown when clicking outside', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <AIModelSelector {...defaultProps} />
        <div data-testid="outside">Outside element</div>
      </div>
    );
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    expect(screen.getByText('GPT-4')).toBeInTheDocument();
    
    // Click outside
    const outsideElement = screen.getByTestId('outside');
    await user.click(outsideElement);
    
    await waitFor(() => {
      expect(screen.queryByText('GPT-4')).not.toBeInTheDocument();
    });
  });

  it('is disabled when disabled prop is true', () => {
    render(<AIModelSelector {...defaultProps} disabled={true} />);
    
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveClass('bg-gray-100', 'cursor-not-allowed', 'opacity-50');
  });

  it('does not open dropdown when disabled', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} disabled={true} />);
    
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Dropdown should not open
    expect(screen.queryByText('GPT-4')).not.toBeInTheDocument();
  });

  it('shows "Select a model" when no model is selected', () => {
    render(<AIModelSelector {...defaultProps} selectedModel="" />);
    
    expect(screen.getByText('Select a model')).toBeInTheDocument();
  });

  it('shows "No models available" when models array is empty', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} models={[]} />);
    
    const button = screen.getByRole('button');
    await user.click(button);
    
    expect(screen.getByText('No models available')).toBeInTheDocument();
  });

  it('shows loading state when model is being changed', async () => {
    const user = userEvent.setup();
    const slowOnModelChange = jest.fn(() => new Promise(resolve => setTimeout(resolve, 100)));
    
    render(<AIModelSelector {...defaultProps} onModelChange={slowOnModelChange} />);
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Click on different model
    const gpt4Option = screen.getByText('GPT-4');
    await user.click(gpt4Option);
    
    // Should show loading spinner
    expect(screen.getByRole('button')).toContainHTML('animate-spin');
  });

  it('shows checkmark for selected model in dropdown', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    // Open dropdown
    const button = screen.getByRole('button');
    await user.click(button);
    
    // Selected model should have checkmark
    const selectedModelRow = screen.getByText('Llama 3.1 70B').closest('button');
    expect(selectedModelRow).toHaveClass('bg-blue-50', 'text-blue-900');
    
    // Should contain checkmark SVG
    const checkmark = selectedModelRow?.querySelector('svg[fill="currentColor"]');
    expect(checkmark).toBeInTheDocument();
  });

  it('rotates arrow icon when dropdown is open', async () => {
    const user = userEvent.setup();
    render(<AIModelSelector {...defaultProps} />);
    
    const button = screen.getByRole('button');
    const arrow = button.querySelector('svg');
    
    // Initially not rotated
    expect(arrow).not.toHaveClass('transform', 'rotate-180');
    
    // Open dropdown
    await user.click(button);
    
    // Should be rotated
    expect(arrow).toHaveClass('transform', 'rotate-180');
  });
});