/**
 * CodeBlock Component Tests
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CodeBlock } from '../CodeBlock';

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

const vhdlCode = `entity counter is
    port (
        clk : in std_logic;
        reset : in std_logic;
        count : out std_logic_vector(7 downto 0)
    );
end entity counter;

architecture behavioral of counter is
    signal internal_count : integer range 0 to 255 := 0;
begin
    process(clk, reset)
    begin
        if reset = '1' then
            internal_count <= 0;
        elsif rising_edge(clk) then
            internal_count <= internal_count + 1;
        end if;
    end process;
    
    count <= std_logic_vector(to_unsigned(internal_count, 8));
end architecture behavioral;`;

const plainTextCode = `This is plain text
without any special syntax
just regular content`;

describe('CodeBlock', () => {
  const defaultProps = {
    code: vhdlCode,
    language: 'vhdl',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders code block with VHDL syntax highlighting', () => {
    render(<CodeBlock {...defaultProps} />);
    
    expect(screen.getByText('VHDL')).toBeInTheDocument();
    expect(screen.getByText('entity')).toBeInTheDocument();
    expect(screen.getByText('std_logic')).toBeInTheDocument();
  });

  it('displays language label in header', () => {
    render(<CodeBlock {...defaultProps} language="javascript" />);
    
    expect(screen.getByText('JAVASCRIPT')).toBeInTheDocument();
  });

  it('shows line numbers when enabled', () => {
    render(<CodeBlock {...defaultProps} showLineNumbers={true} />);
    
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('hides line numbers when disabled', () => {
    render(<CodeBlock {...defaultProps} showLineNumbers={false} />);
    
    // Line numbers should not be visible as separate elements
    const lineNumberContainer = screen.queryByText('1');
    expect(lineNumberContainer).not.toBeInTheDocument();
  });

  it('handles copy functionality', async () => {
    render(<CodeBlock {...defaultProps} />);
    
    const copyButton = screen.getByTitle('Copy code');
    fireEvent.click(copyButton);
    
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(vhdlCode);
    
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
  });

  it('shows copy success state temporarily', async () => {
    render(<CodeBlock {...defaultProps} />);
    
    const copyButton = screen.getByTitle('Copy code');
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
    
    // Success state should disappear after timeout
    await waitFor(() => {
      expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles copy error gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    (navigator.clipboard.writeText as jest.Mock).mockRejectedValue(new Error('Copy failed'));
    
    render(<CodeBlock {...defaultProps} />);
    
    const copyButton = screen.getByTitle('Copy code');
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to copy code:', expect.any(Error));
    });
    
    consoleSpy.mockRestore();
  });

  it('applies custom max height', () => {
    render(<CodeBlock {...defaultProps} maxHeight="200px" />);
    
    const codeContainer = screen.getByRole('region', { hidden: true });
    expect(codeContainer).toHaveStyle({ maxHeight: '200px' });
  });

  it('renders plain text without syntax highlighting', () => {
    render(<CodeBlock code={plainTextCode} language="text" />);
    
    expect(screen.getByText('TEXT')).toBeInTheDocument();
    expect(screen.getByText('This is plain text')).toBeInTheDocument();
  });

  it('highlights VHDL keywords correctly', () => {
    render(<CodeBlock {...defaultProps} />);
    
    // Check that VHDL keywords are highlighted (they should be in the DOM)
    expect(screen.getByText('entity')).toBeInTheDocument();
    expect(screen.getByText('architecture')).toBeInTheDocument();
    expect(screen.getByText('process')).toBeInTheDocument();
    expect(screen.getByText('begin')).toBeInTheDocument();
  });

  it('highlights VHDL types correctly', () => {
    render(<CodeBlock {...defaultProps} />);
    
    expect(screen.getByText('std_logic')).toBeInTheDocument();
    expect(screen.getByText('std_logic_vector')).toBeInTheDocument();
    expect(screen.getByText('integer')).toBeInTheDocument();
  });

  it('handles empty code gracefully', () => {
    render(<CodeBlock code="" language="vhdl" />);
    
    expect(screen.getByText('VHDL')).toBeInTheDocument();
    expect(screen.getByTitle('Copy code')).toBeInTheDocument();
  });

  it('handles very long code with scrolling', () => {
    const longCode = 'line\n'.repeat(100);
    render(<CodeBlock code={longCode} language="text" maxHeight="100px" />);
    
    const codeContainer = screen.getByRole('region', { hidden: true });
    expect(codeContainer).toHaveStyle({ maxHeight: '100px' });
    expect(codeContainer).toHaveClass('overflow-auto');
  });

  it('preserves whitespace and formatting', () => {
    const formattedCode = `  entity test is
    port (
        signal_name : in std_logic
    );
  end entity;`;
    
    render(<CodeBlock code={formattedCode} language="vhdl" />);
    
    // The whitespace should be preserved in the pre element
    const preElement = screen.getByRole('region', { hidden: true }).querySelector('pre');
    expect(preElement).toHaveClass('whitespace-pre-wrap');
  });

  it('shows responsive design elements', () => {
    render(<CodeBlock {...defaultProps} />);
    
    // Check for responsive classes
    const header = screen.getByText('VHDL').closest('div');
    expect(header).toHaveClass('px-3', 'sm:px-4');
    
    const copyButton = screen.getByTitle('Copy code');
    expect(copyButton.querySelector('span')).toHaveClass('hidden', 'sm:inline');
  });
});