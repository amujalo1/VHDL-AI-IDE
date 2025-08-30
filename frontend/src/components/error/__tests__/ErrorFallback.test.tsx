import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorFallback } from '../ErrorFallback';

// Mock window.location.reload
const mockReload = jest.fn();
Object.defineProperty(window, 'location', {
  value: {
    reload: mockReload,
  },
  writable: true,
});

describe('ErrorFallback', () => {
  const mockError = new Error('Test error message');
  const mockResetError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders error message and UI elements', () => {
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('We\'re sorry, but something unexpected happened.')).toBeInTheDocument();
    expect(screen.getByText('Error Details')).toBeInTheDocument();
    expect(screen.getByText('Test error message')).toBeInTheDocument();
    expect(screen.getByText('Try Again')).toBeInTheDocument();
    expect(screen.getByText('Reload Page')).toBeInTheDocument();
  });

  it('displays the error message in a code block', () => {
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    const errorMessage = screen.getByText('Test error message');
    expect(errorMessage).toHaveClass('font-mono', 'text-xs', 'bg-red-100');
  });

  it('calls resetError when Try Again button is clicked', () => {
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    const tryAgainButton = screen.getByText('Try Again');
    fireEvent.click(tryAgainButton);

    expect(mockResetError).toHaveBeenCalledTimes(1);
  });

  it('reloads the page when Reload Page button is clicked', () => {
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    const reloadButton = screen.getByText('Reload Page');
    fireEvent.click(reloadButton);

    expect(mockReload).toHaveBeenCalledTimes(1);
  });

  it('has proper styling and accessibility', () => {
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    const tryAgainButton = screen.getByText('Try Again');
    const reloadButton = screen.getByText('Reload Page');

    expect(tryAgainButton).toHaveClass('bg-blue-600', 'hover:bg-blue-700');
    expect(reloadButton).toHaveClass('bg-white', 'hover:bg-gray-50');

    // Check for focus styles
    expect(tryAgainButton).toHaveClass('focus:outline-none', 'focus:ring-2');
    expect(reloadButton).toHaveClass('focus:outline-none', 'focus:ring-2');
  });

  it('renders warning icons', () => {
    const { container } = render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    const svgElements = container.querySelectorAll('svg');
    expect(svgElements.length).toBeGreaterThan(0);
  });

  it('shows support message', () => {
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    expect(screen.getByText('If this problem persists, please contact support.')).toBeInTheDocument();
  });

  it('handles long error messages', () => {
    const longError = new Error('This is a very long error message that should still be displayed properly in the error fallback component without breaking the layout or causing any issues with the user interface');
    
    render(<ErrorFallback error={longError} resetError={mockResetError} />);

    expect(screen.getByText(longError.message)).toBeInTheDocument();
  });

  it('handles error objects without message', () => {
    const errorWithoutMessage = new Error();
    
    render(<ErrorFallback error={errorWithoutMessage} resetError={mockResetError} />);

    // Should still render the component without crashing
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });
});