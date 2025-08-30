import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GenerateButton from '../GenerateButton';

describe('GenerateButton', () => {
  const defaultProps = {
    onClick: jest.fn(),
    isLoading: false,
    disabled: false,
    prompt: 'Create a 4-bit counter with enable signal',
    selectedModel: 'groq-llama',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with valid form state', () => {
    render(<GenerateButton {...defaultProps} />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Generate Code');
    expect(button).not.toBeDisabled();
  });

  it('shows loading state when isLoading is true', () => {
    render(<GenerateButton {...defaultProps} isLoading={true} />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Generating...');
    expect(button).toBeDisabled();
    expect(screen.getByText('Generating VHDL code...')).toBeInTheDocument();
  });

  it('is disabled when prompt is empty', () => {
    render(<GenerateButton {...defaultProps} prompt="" />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Enter a prompt');
    expect(button).toBeDisabled();
  });

  it('is disabled when prompt is too short', () => {
    render(<GenerateButton {...defaultProps} prompt="short" />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Prompt too short');
    expect(button).toBeDisabled();
  });

  it('is disabled when no model is selected', () => {
    render(<GenerateButton {...defaultProps} selectedModel="" />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Select a model');
    expect(button).toBeDisabled();
  });

  it('is disabled when disabled prop is true', () => {
    render(<GenerateButton {...defaultProps} disabled={true} />);
    
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('calls onClick when clicked and form is valid', async () => {
    const user = userEvent.setup();
    render(<GenerateButton {...defaultProps} />);
    
    const button = screen.getByRole('button');
    await user.click(button);
    
    expect(defaultProps.onClick).toHaveBeenCalled();
  });

  it('does not call onClick when form is invalid', async () => {
    const user = userEvent.setup();
    render(<GenerateButton {...defaultProps} prompt="" />);
    
    const button = screen.getByRole('button');
    await user.click(button);
    
    expect(defaultProps.onClick).not.toHaveBeenCalled();
  });

  it('shows validation message for empty prompt', () => {
    render(<GenerateButton {...defaultProps} prompt="" />);
    
    expect(screen.getByText(/Enter a description of the VHDL logic/)).toBeInTheDocument();
  });

  it('shows validation message for short prompt', () => {
    render(<GenerateButton {...defaultProps} prompt="short" />);
    
    expect(screen.getByText(/Prompt must be at least 10 characters long/)).toBeInTheDocument();
  });

  it('shows validation message for missing model', () => {
    render(<GenerateButton {...defaultProps} selectedModel="" />);
    
    expect(screen.getByText(/Please select an AI model/)).toBeInTheDocument();
  });

  it('shows ready message when form is valid', () => {
    render(<GenerateButton {...defaultProps} />);
    
    expect(screen.getByText(/Ready to generate VHDL code/)).toBeInTheDocument();
  });

  it('shows keyboard shortcut hint when ready', () => {
    render(<GenerateButton {...defaultProps} />);
    
    expect(screen.getByText(/Press/)).toBeInTheDocument();
    expect(screen.getByText(/Ctrl\+Enter/)).toBeInTheDocument();
  });

  it('shows progress indicator when loading', () => {
    render(<GenerateButton {...defaultProps} isLoading={true} />);
    
    expect(screen.getByText('Generating VHDL code...')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { hidden: true })).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(<GenerateButton {...defaultProps} className="custom-class" />);
    
    const container = screen.getByRole('button').closest('.generate-button-container');
    expect(container).toHaveClass('custom-class');
  });

  it('shows loading spinner icon when loading', () => {
    render(<GenerateButton {...defaultProps} isLoading={true} />);
    
    const button = screen.getByRole('button');
    const spinner = button.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('shows lightning icon when not loading', () => {
    render(<GenerateButton {...defaultProps} />);
    
    const button = screen.getByRole('button');
    const icon = button.querySelector('svg');
    expect(icon).toBeInTheDocument();
    expect(icon).not.toHaveClass('animate-spin');
  });
});