/**
 * OutputEntry Component Tests
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OutputEntryComponent } from '../OutputEntry';
import { OutputEntry } from '../../../types/output';

// Mock date-fns
jest.mock('date-fns', () => ({
  formatDistanceToNow: jest.fn(() => '2 minutes ago'),
}));

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

const mockEntry: OutputEntry = {
  id: '1',
  type: 'success',
  content: 'Code generated successfully',
  timestamp: new Date('2024-01-01T10:00:00Z'),
  model: 'gpt-4',
  duration: 1500,
  metadata: {
    tokensUsed: 150,
    codeLength: 500,
    processingTime: 1500,
  },
};

const longContentEntry: OutputEntry = {
  ...mockEntry,
  id: '2',
  content: 'A'.repeat(600), // Long content to test truncation
};

const vhdlCodeEntry: OutputEntry = {
  ...mockEntry,
  id: '3',
  type: 'generation',
  content: `entity counter is
    port (
        clk : in std_logic;
        reset : in std_logic;
        count : out std_logic_vector(7 downto 0)
    );
end entity counter;`,
};

describe('OutputEntryComponent', () => {
  const defaultProps = {
    entry: mockEntry,
    onCopy: jest.fn(),
    showTimestamp: true,
    showMetadata: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders output entry with basic information', () => {
    render(<OutputEntryComponent {...defaultProps} />);
    
    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByText('Code generated successfully')).toBeInTheDocument();
    expect(screen.getByText('2 minutes ago')).toBeInTheDocument();
  });

  it('displays correct icon for different types', () => {
    const { rerender } = render(<OutputEntryComponent {...defaultProps} />);
    expect(screen.getByText('✅')).toBeInTheDocument();

    rerender(<OutputEntryComponent {...defaultProps} entry={{ ...mockEntry, type: 'error' }} />);
    expect(screen.getByText('❌')).toBeInTheDocument();

    rerender(<OutputEntryComponent {...defaultProps} entry={{ ...mockEntry, type: 'explanation' }} />);
    expect(screen.getByText('💡')).toBeInTheDocument();
  });

  it('applies correct styling for different types', () => {
    const { rerender } = render(<OutputEntryComponent {...defaultProps} />);
    
    const container = screen.getByText('Success').closest('div');
    expect(container).toHaveClass('border-green-200');

    rerender(<OutputEntryComponent {...defaultProps} entry={{ ...mockEntry, type: 'error' }} />);
    const errorContainer = screen.getByText('Error').closest('div');
    expect(errorContainer).toHaveClass('border-red-200');
  });

  it('handles copy functionality', async () => {
    render(<OutputEntryComponent {...defaultProps} />);
    
    const copyButton = screen.getByTitle('Copy to clipboard');
    fireEvent.click(copyButton);
    
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Code generated successfully');
    expect(defaultProps.onCopy).toHaveBeenCalled();
    
    await waitFor(() => {
      expect(screen.getByText('✓')).toBeInTheDocument();
    });
  });

  it('shows metadata when enabled', () => {
    render(<OutputEntryComponent {...defaultProps} />);
    
    expect(screen.getByText('gpt-4')).toBeInTheDocument();
    expect(screen.getByText('1500ms')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument(); // tokens
    expect(screen.getByText('500 chars')).toBeInTheDocument(); // code length
  });

  it('hides metadata when disabled', () => {
    render(<OutputEntryComponent {...defaultProps} showMetadata={false} />);
    
    expect(screen.queryByText('gpt-4')).not.toBeInTheDocument();
    expect(screen.queryByText('1500ms')).not.toBeInTheDocument();
  });

  it('hides timestamp when disabled', () => {
    render(<OutputEntryComponent {...defaultProps} showTimestamp={false} />);
    
    expect(screen.queryByText('2 minutes ago')).not.toBeInTheDocument();
  });

  it('handles long content with expand/collapse', () => {
    render(<OutputEntryComponent {...defaultProps} entry={longContentEntry} />);
    
    expect(screen.getByText('Show more')).toBeInTheDocument();
    expect(screen.getByText(/A{500}\.{3}/)).toBeInTheDocument(); // Truncated content
    
    fireEvent.click(screen.getByText('Show more'));
    
    expect(screen.getByText('Show less')).toBeInTheDocument();
    expect(screen.getByText('A'.repeat(600))).toBeInTheDocument(); // Full content
  });

  it('renders VHDL code with syntax highlighting', () => {
    render(<OutputEntryComponent {...defaultProps} entry={vhdlCodeEntry} />);
    
    expect(screen.getByText('entity')).toBeInTheDocument();
    expect(screen.getByText('std_logic')).toBeInTheDocument();
    expect(screen.getByText('VHDL')).toBeInTheDocument(); // Language label
  });

  it('displays generation type as "Code Generated"', () => {
    render(<OutputEntryComponent {...defaultProps} entry={{ ...mockEntry, type: 'generation' }} />);
    
    expect(screen.getByText('Code Generated')).toBeInTheDocument();
  });

  it('handles copy error gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    (navigator.clipboard.writeText as jest.Mock).mockRejectedValue(new Error('Copy failed'));
    
    render(<OutputEntryComponent {...defaultProps} />);
    
    const copyButton = screen.getByTitle('Copy to clipboard');
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to copy text:', expect.any(Error));
    });
    
    consoleSpy.mockRestore();
  });

  it('does not show expand button for short content', () => {
    render(<OutputEntryComponent {...defaultProps} />);
    
    expect(screen.queryByText('Show more')).not.toBeInTheDocument();
    expect(screen.queryByText('Show less')).not.toBeInTheDocument();
  });
});