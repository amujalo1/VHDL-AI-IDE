/**
 * Output Panel Demo Component
 * Demonstrates the output panel functionality with sample data
 */

import React, { useState } from 'react';
import { OutputPanel } from './OutputPanel';
import { OutputEntry } from '../../types/output';

const sampleOutputs: OutputEntry[] = [
  {
    id: '1',
    type: 'generation',
    content: `entity counter is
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
end architecture behavioral;`,
    timestamp: new Date(Date.now() - 300000), // 5 minutes ago
    model: 'gpt-4',
    duration: 2500,
    metadata: {
      tokensUsed: 245,
      codeLength: 456,
      processingTime: 2500,
      operation: 'generate',
    },
  },
  {
    id: '2',
    type: 'explanation',
    content: `This VHDL code defines a simple 8-bit counter entity with the following components:

1. **Entity Declaration**: Defines the interface with clock, reset, and count output ports
2. **Architecture**: Implements the counter logic using a behavioral approach
3. **Internal Signal**: Uses an integer signal for easier arithmetic operations
4. **Process**: Synchronous process that responds to clock and reset signals
5. **Reset Logic**: Asynchronous reset that clears the counter to 0
6. **Clock Logic**: Increments counter on rising edge of clock
7. **Output Assignment**: Converts integer to std_logic_vector for output

The counter will increment from 0 to 255 and then wrap around to 0 again.`,
    timestamp: new Date(Date.now() - 240000), // 4 minutes ago
    model: 'claude-3',
    duration: 1800,
    metadata: {
      tokensUsed: 180,
      processingTime: 1800,
      operation: 'explain',
    },
  },
  {
    id: '3',
    type: 'error',
    content: 'Failed to generate testbench: The prompt was too vague. Please provide more specific requirements for the testbench, including:\n\n- Test scenarios to cover\n- Expected input/output behavior\n- Timing requirements\n- Any specific edge cases to test',
    timestamp: new Date(Date.now() - 180000), // 3 minutes ago
    model: 'gpt-4',
    duration: 1200,
    metadata: {
      processingTime: 1200,
      operation: 'generate',
    },
  },
  {
    id: '4',
    type: 'modification',
    content: `entity counter is
    port (
        clk : in std_logic;
        reset : in std_logic;
        enable : in std_logic;  -- Added enable signal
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
        elsif rising_edge(clk) and enable = '1' then  -- Added enable condition
            internal_count <= internal_count + 1;
        end if;
    end process;
    
    count <= std_logic_vector(to_unsigned(internal_count, 8));
end architecture behavioral;`,
    timestamp: new Date(Date.now() - 120000), // 2 minutes ago
    model: 'gpt-4',
    duration: 1900,
    metadata: {
      tokensUsed: 195,
      codeLength: 478,
      processingTime: 1900,
      operation: 'modify',
    },
  },
  {
    id: '5',
    type: 'success',
    content: 'Code successfully generated and validated. The VHDL syntax is correct and follows best practices.',
    timestamp: new Date(Date.now() - 60000), // 1 minute ago
    model: 'claude-3',
    duration: 800,
    metadata: {
      processingTime: 800,
      operation: 'validate',
    },
  },
  {
    id: '6',
    type: 'warning',
    content: 'The generated code uses integer arithmetic which may not be synthesizable on all FPGA platforms. Consider using unsigned arithmetic from the numeric_std library for better portability.',
    timestamp: new Date(Date.now() - 30000), // 30 seconds ago
    model: 'gpt-4',
    duration: 1100,
    metadata: {
      processingTime: 1100,
      operation: 'analyze',
    },
  },
];

export const OutputDemo: React.FC = () => {
  const [outputs, setOutputs] = useState<OutputEntry[]>(sampleOutputs);
  const [isLoading, setIsLoading] = useState(false);

  const handleClear = () => {
    setOutputs([]);
  };

  const handleCopyOutput = (outputId: string) => {
    console.log(`Copied output: ${outputId}`);
  };

  const addSampleOutput = (type: OutputEntry['type']) => {
    const newOutput: OutputEntry = {
      id: crypto.randomUUID(),
      type,
      content: `Sample ${type} output generated at ${new Date().toLocaleTimeString()}`,
      timestamp: new Date(),
      model: 'demo-model',
      duration: Math.floor(Math.random() * 2000) + 500,
      metadata: {
        tokensUsed: Math.floor(Math.random() * 200) + 50,
        processingTime: Math.floor(Math.random() * 2000) + 500,
        operation: 'demo',
      },
    };

    setOutputs(prev => [newOutput, ...prev]);
  };

  const simulateLoading = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addSampleOutput('generation');
    }, 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Output Panel Demo
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Interactive demonstration of the VHDL AI IDE output panel component
        </p>
      </div>

      {/* Demo Controls */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
          Demo Controls
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => addSampleOutput('success')}
            className="px-3 py-1 bg-green-100 text-green-800 rounded-md hover:bg-green-200 transition-colors"
          >
            Add Success
          </button>
          <button
            onClick={() => addSampleOutput('error')}
            className="px-3 py-1 bg-red-100 text-red-800 rounded-md hover:bg-red-200 transition-colors"
          >
            Add Error
          </button>
          <button
            onClick={() => addSampleOutput('explanation')}
            className="px-3 py-1 bg-blue-100 text-blue-800 rounded-md hover:bg-blue-200 transition-colors"
          >
            Add Explanation
          </button>
          <button
            onClick={() => addSampleOutput('modification')}
            className="px-3 py-1 bg-purple-100 text-purple-800 rounded-md hover:bg-purple-200 transition-colors"
          >
            Add Modification
          </button>
          <button
            onClick={() => addSampleOutput('warning')}
            className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-md hover:bg-yellow-200 transition-colors"
          >
            Add Warning
          </button>
          <button
            onClick={simulateLoading}
            disabled={isLoading}
            className="px-3 py-1 bg-gray-100 text-gray-800 rounded-md hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Simulate Loading'}
          </button>
        </div>
      </div>

      {/* Output Panel */}
      <div className="h-96 border border-gray-200 dark:border-gray-700 rounded-lg">
        <OutputPanel
          outputs={outputs}
          isLoading={isLoading}
          onClear={handleClear}
          onCopyOutput={handleCopyOutput}
          maxHeight="100%"
        />
      </div>

      {/* Features List */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-gray-100">
          Features Demonstrated
        </h2>
        <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <li>✅ Scrollable output with different entry types</li>
          <li>✅ Syntax highlighting for VHDL code blocks</li>
          <li>✅ Copy-to-clipboard functionality</li>
          <li>✅ Search and filter capabilities</li>
          <li>✅ Responsive design for different screen sizes</li>
          <li>✅ Auto-scroll toggle</li>
          <li>✅ Timestamp and metadata display</li>
          <li>✅ Loading states and error handling</li>
          <li>✅ Expandable long content</li>
          <li>✅ Clear output history</li>
        </ul>
      </div>
    </div>
  );
};