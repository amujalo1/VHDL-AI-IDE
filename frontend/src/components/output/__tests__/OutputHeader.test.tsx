/**
 * OutputHeader Component Tests
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { OutputHeader } from '../OutputHeader';

describe('OutputHeader', () => {
  const defaultProps = {
    outputCount: 5,
    totalCount: 10,
    onClear: jest.fn(),
    isAutoScrollEnabled: true,
    onToggleAutoScroll: jest.fn(),
    searchQuery: '',
    onSearchChange: jest.fn(),
    showSearch: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders header with output count', () => {
    render(<OutputHeader {...defaultProps} />);
    
    expect(screen.getByText('Output')).toBeInTheDocument();
    expect(screen.getByText('5 entries')).toBeInTheDocument();
  });

  it('shows singular form for single entry', () => {
    render(<OutputHeader {...defaultProps} outputCount={1} />);
    
    expect(screen.getByText('1 entry')).toBeInTheDocument();
  });

  it('displays auto-scroll button with correct state', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const autoScrollButton = screen.getByTitle('Auto-scroll: On');
    expect(autoScrollButton).toHaveClass('bg-blue-100');
  });

  it('displays auto-scroll button as disabled when off', () => {
    render(<OutputHeader {...defaultProps} isAutoScrollEnabled={false} />);
    
    const autoScrollButton = screen.getByTitle('Auto-scroll: Off');
    expect(autoScrollButton).toHaveClass('bg-gray-100');
  });

  it('handles auto-scroll toggle', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const autoScrollButton = screen.getByTitle('Auto-scroll: On');
    fireEvent.click(autoScrollButton);
    
    expect(defaultProps.onToggleAutoScroll).toHaveBeenCalled();
  });

  it('displays clear button', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const clearButton = screen.getByTitle('Clear all output');
    expect(clearButton).toBeInTheDocument();
    expect(clearButton).not.toBeDisabled();
  });

  it('disables clear button when no outputs', () => {
    render(<OutputHeader {...defaultProps} totalCount={0} />);
    
    const clearButton = screen.getByTitle('Clear all output');
    expect(clearButton).toBeDisabled();
  });

  it('handles clear button click', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const clearButton = screen.getByTitle('Clear all output');
    fireEvent.click(clearButton);
    
    expect(defaultProps.onClear).toHaveBeenCalled();
  });

  it('shows search input when enabled', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const searchInput = screen.getByPlaceholderText('Search output...');
    expect(searchInput).toBeInTheDocument();
  });

  it('hides search input when disabled', () => {
    render(<OutputHeader {...defaultProps} showSearch={false} />);
    
    const searchInput = screen.queryByPlaceholderText('Search output...');
    expect(searchInput).not.toBeInTheDocument();
  });

  it('displays current search query', () => {
    render(<OutputHeader {...defaultProps} searchQuery="test query" />);
    
    const searchInput = screen.getByDisplayValue('test query');
    expect(searchInput).toBeInTheDocument();
  });

  it('handles search input change', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const searchInput = screen.getByPlaceholderText('Search output...');
    fireEvent.change(searchInput, { target: { value: 'new search' } });
    
    expect(defaultProps.onSearchChange).toHaveBeenCalledWith('new search');
  });

  it('shows clear search button when query exists', () => {
    render(<OutputHeader {...defaultProps} searchQuery="test" />);
    
    const clearSearchButton = screen.getByRole('button', { name: /clear search/i });
    expect(clearSearchButton).toBeInTheDocument();
  });

  it('hides clear search button when no query', () => {
    render(<OutputHeader {...defaultProps} searchQuery="" />);
    
    const clearSearchButton = screen.queryByRole('button', { name: /clear search/i });
    expect(clearSearchButton).not.toBeInTheDocument();
  });

  it('handles clear search button click', () => {
    render(<OutputHeader {...defaultProps} searchQuery="test" />);
    
    const clearSearchButton = screen.getByRole('button', { name: /clear search/i });
    fireEvent.click(clearSearchButton);
    
    expect(defaultProps.onSearchChange).toHaveBeenCalledWith('');
  });

  it('shows responsive design elements', () => {
    render(<OutputHeader {...defaultProps} />);
    
    // Check for responsive classes
    const header = screen.getByText('Output').closest('div');
    expect(header).toHaveClass('p-3', 'sm:p-4');
    
    const title = screen.getByText('Output');
    expect(title).toHaveClass('text-base', 'sm:text-lg');
  });

  it('handles keyboard navigation in search', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const searchInput = screen.getByPlaceholderText('Search output...');
    
    // Test Enter key (should not cause any action, just normal input behavior)
    fireEvent.keyDown(searchInput, { key: 'Enter', code: 'Enter' });
    
    // Test Escape key (could be used to clear search in future)
    fireEvent.keyDown(searchInput, { key: 'Escape', code: 'Escape' });
    
    // Input should still be functional
    fireEvent.change(searchInput, { target: { value: 'keyboard test' } });
    expect(defaultProps.onSearchChange).toHaveBeenCalledWith('keyboard test');
  });

  it('maintains focus management', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const searchInput = screen.getByPlaceholderText('Search output...');
    searchInput.focus();
    
    expect(document.activeElement).toBe(searchInput);
  });

  it('shows correct button sizes on different screen sizes', () => {
    render(<OutputHeader {...defaultProps} />);
    
    const autoScrollButton = screen.getByTitle('Auto-scroll: On');
    const clearButton = screen.getByTitle('Clear all output');
    
    // Check for responsive padding classes
    expect(autoScrollButton).toHaveClass('p-1.5', 'sm:p-2');
    expect(clearButton).toHaveClass('p-1.5', 'sm:p-2');
    
    // Check for responsive icon sizes
    const icons = screen.getAllByRole('img', { hidden: true });
    icons.forEach(icon => {
      expect(icon).toHaveClass('w-3', 'h-3', 'sm:w-4', 'sm:h-4');
    });
  });
});