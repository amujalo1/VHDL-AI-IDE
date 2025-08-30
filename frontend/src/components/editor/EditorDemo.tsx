/**
 * Editor Demo Component
 * Demonstrates Monaco Editor integration with VHDL syntax support
 */

import React, { useState } from 'react';
import CodeEditorPanel from './CodeEditorPanel';
import { EditorTab, EditorSelection } from '../../types/editor';

const EditorDemo: React.FC = () => {
  const [designCode, setDesignCode] = useState(`-- VHDL Design Example
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;
use IEEE.NUMERIC_STD.ALL;

entity counter is
    Port ( 
        clk : in STD_LOGIC;
        reset : in STD_LOGIC;
        enable : in STD_LOGIC;
        count : out STD_LOGIC_VECTOR (7 downto 0)
    );
end counter;

architecture Behavioral of counter is
    signal count_reg : unsigned(7 downto 0) := (others => '0');
begin
    process(clk, reset)
    begin
        if reset = '1' then
            count_reg <= (others => '0');
        elsif rising_edge(clk) then
            if enable = '1' then
                count_reg <= count_reg + 1;
            end if;
        end if;
    end process;
    
    count <= std_logic_vector(count_reg);
end Behavioral;`);

  const [testbenchCode, setTestbenchCode] = useState(`-- VHDL Testbench Example
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;
use IEEE.NUMERIC_STD.ALL;

entity counter_tb is
end counter_tb;

architecture Behavioral of counter_tb is
    component counter
        Port ( 
            clk : in STD_LOGIC;
            reset : in STD_LOGIC;
            enable : in STD_LOGIC;
            count : out STD_LOGIC_VECTOR (7 downto 0)
        );
    end component;
    
    signal clk : STD_LOGIC := '0';
    signal reset : STD_LOGIC := '0';
    signal enable : STD_LOGIC := '0';
    signal count : STD_LOGIC_VECTOR (7 downto 0);
    
    constant clk_period : time := 10 ns;
    
begin
    uut: counter PORT MAP (
        clk => clk,
        reset => reset,
        enable => enable,
        count => count
    );
    
    clk_process: process
    begin
        clk <= '0';
        wait for clk_period/2;
        clk <= '1';
        wait for clk_period/2;
    end process;
    
    stim_proc: process
    begin
        reset <= '1';
        wait for 100 ns;
        reset <= '0';
        enable <= '1';
        wait for 1000 ns;
        enable <= '0';
        wait;
    end process;
end Behavioral;`);

  const [activeTab, setActiveTab] = useState<EditorTab>('design');
  const [currentSelection, setCurrentSelection] = useState<EditorSelection | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const handleCodeChange = (tab: EditorTab, code: string) => {
    if (tab === 'design') {
      setDesignCode(code);
    } else {
      setTestbenchCode(code);
    }
  };

  const handleSelectionChange = (selection: EditorSelection | null, tab: EditorTab) => {
    setCurrentSelection(selection);
    console.log('Selection changed:', { selection, tab });
  };

  const handleTabChange = (tab: EditorTab) => {
    setActiveTab(tab);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          VHDL Monaco Editor Demo
        </h1>
        <p className="text-gray-600">
          Demonstrating Monaco Editor integration with VHDL syntax highlighting,
          dual-tab editing, and selection tracking.
        </p>
      </div>

      {/* Controls */}
      <div className="mb-4 flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700">Theme:</label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
        
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700">Active Tab:</label>
          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
            {activeTab}
          </span>
        </div>
        
        {currentSelection && (
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Selection:</label>
            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-sm">
              {currentSelection.selectedText.length} chars
            </span>
          </div>
        )}
      </div>

      {/* Editor */}
      <div className="border border-gray-200 rounded-lg shadow-lg">
        <CodeEditorPanel
          designCode={designCode}
          testbenchCode={testbenchCode}
          onCodeChange={handleCodeChange}
          onSelectionChange={handleSelectionChange}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          theme={theme}
          height="600px"
        />
      </div>

      {/* Selection Info */}
      {currentSelection && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Current Selection
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Position:</span> 
              {currentSelection.startLine}:{currentSelection.startColumn} - {currentSelection.endLine}:{currentSelection.endColumn}
            </div>
            <div>
              <span className="font-medium">Length:</span> {currentSelection.selectedText.length} characters
            </div>
          </div>
          <div className="mt-2">
            <span className="font-medium">Selected Text:</span>
            <pre className="mt-1 p-2 bg-white border rounded text-xs overflow-x-auto">
              {currentSelection.selectedText}
            </pre>
          </div>
        </div>
      )}

      {/* Features List */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            Editor Features
          </h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>✅ VHDL syntax highlighting</li>
            <li>✅ Line numbers and bracket matching</li>
            <li>✅ Auto-indentation and formatting</li>
            <li>✅ Dual-tab editing (Design/Testbench)</li>
            <li>✅ Content and cursor position preservation</li>
            <li>✅ Light and dark themes</li>
            <li>✅ Minimap and code folding</li>
            <li>✅ IntelliSense and suggestions</li>
          </ul>
        </div>
        
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            Selection Features
          </h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>✅ Real-time selection tracking</li>
            <li>✅ Selection validation</li>
            <li>✅ Multi-line selection support</li>
            <li>✅ Tab-specific selection memory</li>
            <li>✅ Selection history tracking</li>
            <li>✅ Visual feedback for selections</li>
            <li>✅ Character and line count display</li>
            <li>✅ Invalid selection indicators</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default EditorDemo;