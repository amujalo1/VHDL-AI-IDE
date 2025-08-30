/**
 * OutputPanel Component Tests
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OutputPanel } from '../OutputPanel';
import { OutputEntry } from '../../../types/output';
import { useAppStore } from '../../../store';

// Mock the store
jest.mock('../../../store', () => ({
  useAppStore: jest.fn(),
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  formatDistanceToNow: jest.fn(() => '2 minutes ago'),
}));

const mockUseAppStore = useAppStore as jest.MockedFunction<typeof useAppStore>;

const mockOutputs: OutputEntry[] = [
  {
    id: '1',
    type: 'success',
    content: 'Code generated successfully',
    timestamp: new Date('2024-01-01T10:00:00Z'),
    model: 'gpt-4',
    duration: 1500,
  },
  {
    id: '2',
    type: 'error',
    content: 'Failed to generate code: Invalid prompt',
    timestamp: new Date('2024-01-01T10:05:00Z'),
    model: 'claude-3',
    duration: 800,
  },
  {
    id: '3',
    type: 'explanation',
    content: 'This VHDL code defines a simple counter entity...',
    timestamp: new Date('2024-01-01T10:10:00Z'),
    model: 'gpt-4',
    duration: 2000,
  },
];

const mockStore = {
  output: {
    displayConfig: {
      maxEntries: 100,
      autoScroll: true,
      showTimestamps: true,
      showMetadata: true,
      groupByType: false,
      enableSearch: true,
    },
    isAutoScrollEnabled: true,
    searchQuery: '',
  },
  setSearchQuery: jest.fn(),
  updateDisplayConfig: jest.fn(),
};

describe('OutputPanel', () => {
  const defaultProps = {
    outputs: mockOutputs,
    isLoading: false,
    onClear: jest.fn(),
    onCopyOutput: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAppStore.mockReturnValue(mockStore as any);
  });

  it('renders output panel with entries', () => {
    render(<OutputPanel {...defaultProps} />);
    
    expect(screen.getByText('Output')).toBeInTheDocument();
    expect(screen.getByText('3 entries')).toBeInTheDocument();
    expect(screen.getByText('Code generated successfully')).toBeInTheDocument();
    expect(screen.getByText('Failed to generate code: Invalid prompt')).toBeInTheDocument();
  });

  it('displays empty state when no outputs', () => {
    render(<OutputPanel {...defaultProps} outputs={[]} />);
    
    expect(screen.getByText('No output yet')).toBeInTheDocument();
    expect(screen.getByText(/Generate code, explain sections/)).toBeInTheDocument();
  });

  it('displays loading state', () => {
    render(<OutputPanel {...defaultProps} isLoading={true} />);
    
    expect(screen.getByText('Processing request...')).toBeInTheDocument();
  });

  it('handles search functionality', () => {
    render(<OutputPanel {...defaultProps} />);
    
    const searchInput = screen.getByPlaceholderText('Search output...');
    fireEvent.change(searchInput, { target: { value: 'error' } });
    
    expect(mockStore.setSearchQuery).toHaveBeenCalledWith('error');
  });

  it('handles clear all functionality', () => {
    // Mock window.confirm
    const originalConfirm = window.confirm;
    window.confirm = jest.fn(() => true);
    
    render(<OutputPanel {...defaultProps} />);
    
    const clearButton = screen.getByTitle('Clear all output');
    fireEvent.click(clearButton);
    
    expect(defaultProps.onClear).toHaveBeenCalled();
    
    // Restore window.confirm
    window.confirm = originalConfirm;
  });

  it('handles auto-scroll toggle', () => {
    render(<OutputPanel {...defaultProps} />);
    
    const autoScrollButton = screen.getByTitle('Auto-scroll: On');
    fireEvent.click(autoScrollButton);
    
    expect(mockStore.updateDisplayConfig).toHaveBeenCalledWith({ autoScroll: false });
  });

  it('filters outputs based on search query', () => {
    const storeWithSearch = {
      ...mockStore,
      output: {
        ...mockStore.output,
        searchQuery: 'error',
      },
    };
    mockUseAppStore.mockReturnValue(storeWithSearch as any);
    
    render(<OutputPanel {...defaultProps} />);
    
    expect(screen.getByText('Failed to generate code: Invalid prompt')).toBeInTheDocument();
    expect(screen.queryByText('Code generated successfully')).not.toBeInTheDocument();
  });

  it('displays correct entry count with search', () => {
    const storeWithSearch = {
      ...mockStore,
      output: {
        ...mockStore.output,
        searchQuery: 'error',
      },
    };
    mockUseAppStore.mockReturnValue(storeWithSearch as any);
    
    render(<OutputPanel {...defaultProps} />);
    
    expect(screen.getByText('1 entry matching "error" (3 total)')).toBeInTheDocument();
  });

  it('handles copy output functionality', () => {
    render(<OutputPanel {...defaultProps} />);
    
    const copyButtons = screen.getAllByTitle('Copy to clipboard');
    fireEvent.click(copyButtons[0]);
    
    expect(defaultProps.onCopyOutput).toHaveBeenCalledWith('1');
  });

  it('disables clear button when no outputs', () => {
    render(<OutputPanel {...defaultProps} outputs={[]} />);
    
    const clearButton = screen.getByTitle('Clear all output');
    expect(clearButton).toBeDisabled();
  });

  it('applies custom max height', () => {
    render(<OutputPanel {...defaultProps} maxHeight="500px" />);
    
    const scrollContainer = screen.getByRole('region', { hidden: true });
    expect(scrollContainer).toHaveStyle({ maxHeight: '500px' });
  });

  it('shows search results message when no matches', () => {
    const storeWithSearch = {
      ...mockStore,
      output: {
        ...mockStore.output,
        searchQuery: 'nonexistent',
      },
    };
    mockUseAppStore.mockReturnValue(storeWithSearch as any);
    
    render(<OutputPanel {...defaultProps} />);
    
    expect(screen.getByText('No results found for "nonexistent"')).toBeInTheDocument();
  });
});