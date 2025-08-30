/**
 * OutputFilter Component Tests
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { OutputFilter } from '../OutputFilter';
import { useAppStore } from '../../../store';

// Mock the store
jest.mock('../../../store', () => ({
  useAppStore: jest.fn(),
}));

const mockUseAppStore = useAppStore as jest.MockedFunction<typeof useAppStore>;

const mockStore = {
  output: {
    filter: {
      types: ['success', 'error', 'explanation'],
    },
  },
  setOutputFilter: jest.fn(),
};

describe('OutputFilter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAppStore.mockReturnValue(mockStore as any);
  });

  it('renders filter options', () => {
    render(<OutputFilter />);
    
    expect(screen.getByText('Filter by type:')).toBeInTheDocument();
    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('displays all output type buttons', () => {
    render(<OutputFilter />);
    
    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByText('Generation')).toBeInTheDocument();
    expect(screen.getByText('Errors')).toBeInTheDocument();
    expect(screen.getByText('Warnings')).toBeInTheDocument();
    expect(screen.getByText('Explanations')).toBeInTheDocument();
    expect(screen.getByText('Modifications')).toBeInTheDocument();
    expect(screen.getByText('Info')).toBeInTheDocument();
  });

  it('shows selected state for active filters', () => {
    render(<OutputFilter />);
    
    const successButton = screen.getByText('Success').closest('button');
    const errorButton = screen.getByText('Errors').closest('button');
    const warningButton = screen.getByText('Warnings').closest('button');
    
    // Selected types should have blue styling
    expect(successButton).toHaveClass('bg-blue-100');
    expect(errorButton).toHaveClass('bg-blue-100');
    
    // Unselected types should have gray styling
    expect(warningButton).toHaveClass('bg-gray-100');
  });

  it('handles type toggle functionality', () => {
    render(<OutputFilter />);
    
    const warningButton = screen.getByText('Warnings').closest('button');
    fireEvent.click(warningButton!);
    
    expect(mockStore.setOutputFilter).toHaveBeenCalledWith({
      types: ['success', 'error', 'explanation', 'warning'],
    });
  });

  it('handles deselecting active type', () => {
    render(<OutputFilter />);
    
    const successButton = screen.getByText('Success').closest('button');
    fireEvent.click(successButton!);
    
    expect(mockStore.setOutputFilter).toHaveBeenCalledWith({
      types: ['error', 'explanation'],
    });
  });

  it('handles select all functionality', () => {
    render(<OutputFilter />);
    
    const selectAllButton = screen.getByText('All');
    fireEvent.click(selectAllButton);
    
    expect(mockStore.setOutputFilter).toHaveBeenCalledWith({
      types: ['success', 'generation', 'error', 'warning', 'explanation', 'modification', 'info'],
    });
  });

  it('handles select none functionality', () => {
    render(<OutputFilter />);
    
    const selectNoneButton = screen.getByText('None');
    fireEvent.click(selectNoneButton);
    
    expect(mockStore.setOutputFilter).toHaveBeenCalledWith({
      types: [],
    });
  });

  it('displays icons for each type', () => {
    render(<OutputFilter />);
    
    // Check that icons are present (emojis)
    expect(screen.getByText('✅')).toBeInTheDocument(); // Success
    expect(screen.getByText('❌')).toBeInTheDocument(); // Error
    expect(screen.getByText('⚠️')).toBeInTheDocument(); // Warning
    expect(screen.getByText('💡')).toBeInTheDocument(); // Explanation
    expect(screen.getByText('🔧')).toBeInTheDocument(); // Modification/Generation
    expect(screen.getByText('ℹ️')).toBeInTheDocument(); // Info
  });

  it('handles empty filter types gracefully', () => {
    const storeWithEmptyFilter = {
      ...mockStore,
      output: {
        filter: {
          types: [],
        },
      },
    };
    mockUseAppStore.mockReturnValue(storeWithEmptyFilter as any);
    
    render(<OutputFilter />);
    
    // All buttons should appear unselected
    const buttons = screen.getAllByRole('button').filter(btn => 
      btn.textContent && !['All', 'None'].includes(btn.textContent)
    );
    
    buttons.forEach(button => {
      expect(button).toHaveClass('bg-gray-100');
    });
  });

  it('handles undefined filter types gracefully', () => {
    const storeWithUndefinedFilter = {
      ...mockStore,
      output: {
        filter: {
          types: undefined,
        },
      },
    };
    mockUseAppStore.mockReturnValue(storeWithUndefinedFilter as any);
    
    render(<OutputFilter />);
    
    // Should default to all selected when types is undefined
    const buttons = screen.getAllByRole('button').filter(btn => 
      btn.textContent && !['All', 'None'].includes(btn.textContent)
    );
    
    buttons.forEach(button => {
      expect(button).toHaveClass('bg-blue-100');
    });
  });

  it('shows responsive design elements', () => {
    render(<OutputFilter />);
    
    // Check for responsive classes
    const container = screen.getByText('Filter by type:').closest('div');
    expect(container).toHaveClass('px-3', 'sm:px-4');
    
    // Check button responsive text
    const buttons = screen.getAllByRole('button').filter(btn => 
      btn.textContent && !['All', 'None'].includes(btn.textContent)
    );
    
    buttons.forEach(button => {
      const hiddenSpan = button.querySelector('.hidden.sm\\:inline');
      const visibleSpan = button.querySelector('.sm\\:hidden');
      expect(hiddenSpan || visibleSpan).toBeInTheDocument();
    });
  });

  it('maintains button state consistency', () => {
    render(<OutputFilter />);
    
    // Toggle a type on and off
    const infoButton = screen.getByText('Info').closest('button');
    
    // Initially unselected
    expect(infoButton).toHaveClass('bg-gray-100');
    
    // Click to select
    fireEvent.click(infoButton!);
    expect(mockStore.setOutputFilter).toHaveBeenCalledWith({
      types: ['success', 'error', 'explanation', 'info'],
    });
  });
});