/**
 * Demo component for ActionButtons and ModificationModal
 * Shows how the dynamic action buttons work with code selection
 */

import React, { useState } from 'react';
import ActionButtons from './ActionButtons';
import ModificationModal from './ModificationModal';
import { EditorSelection, EditorTab } from '../../types/editor';

const ActionButtonsDemo: React.FC = () => {
  const [hasSelection, setHasSelection] = useState(false);
  const [isValidSelection, setIsValidSelection] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>('design');
  const [output, setOutput] = useState<string[]>([]);

  // Mock selection data
  const mockSelection: EditorSelection = {
    startLine: 1,
    startColumn: 1,
    endLine: 3,
    endColumn: 25,
    selectedText: `signal clk : std_logic;
signal rst : std_logic;
signal data : std_logic_vector(7 downto 0);`
  };

  const currentSelection = hasSelection ? mockSelection : null;

  // Handle explain code
  const handleExplain = (selection: EditorSelection, tab: EditorTab) => {
    setIsLoading(true);
    setOutput(prev => [...prev, `Explaining code from ${tab}.vhd: "${selection.selectedText.substring(0, 50)}..."`]);
    
    // Simulate API call
    setTimeout(() => {
      setOutput(prev => [...prev, 'AI Response: This code declares three signals - a clock, reset, and 8-bit data vector.']);
      setIsLoading(false);
    }, 2000);
  };

  // Handle modify code request
  const handleModifyRequest = (selection: EditorSelection, tab: EditorTab) => {
    setIsModalOpen(true);
  };

  // Handle modify code submission
  const handleModifySubmit = (instructions: string, selection: EditorSelection, tab: EditorTab) => {
    setIsLoading(true);
    setIsModalOpen(false);
    setOutput(prev => [...prev, `Modifying code from ${tab}.vhd with instructions: "${instructions}"`]);
    
    // Simulate API call
    setTimeout(() => {
      setOutput(prev => [...prev, 'AI Response: Code has been modified according to your instructions.']);
      setIsLoading(false);
    }, 2000);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Dynamic Action Buttons Demo</h2>
      
      {/* Controls */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <h3 className="text-lg font-semibold mb-4">Demo Controls</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={hasSelection}
                onChange={(e) => setHasSelection(e.target.checked)}
                className="rounded"
              />
              <span>Has Selection</span>
            </label>
          </div>
          
          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={isValidSelection}
                onChange={(e) => setIsValidSelection(e.target.checked)}
                disabled={!hasSelection}
                className="rounded"
              />
              <span>Valid Selection</span>
            </label>
          </div>
          
          <div>
            <label className="flex items-center space-x-2">
              <span>Active Tab:</span>
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as EditorTab)}
                className="border rounded px-2 py-1"
              >
                <option value="design">Design</option>
                <option value="testbench">Testbench</option>
              </select>
            </label>
          </div>
          
          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={isLoading}
                onChange={(e) => setIsLoading(e.target.checked)}
                className="rounded"
              />
              <span>Loading State</span>
            </label>
          </div>
        </div>
      </div>

      {/* Mock Editor Area */}
      <div className="bg-white border-2 border-gray-200 rounded-lg p-4 mb-6 relative min-h-[300px]">
        <h3 className="text-lg font-semibold mb-4">Mock Editor ({activeTab}.vhd)</h3>
        
        <div className="bg-gray-900 text-green-400 p-4 rounded font-mono text-sm">
          <pre>
{`-- VHDL Code Example
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

entity example is
    Port ( 
        clk : in STD_LOGIC;
        rst : in STD_LOGIC;
        data_in : in STD_LOGIC_VECTOR(7 downto 0);
        data_out : out STD_LOGIC_VECTOR(7 downto 0)
    );
end example;

architecture Behavioral of example is
    `}<span className={hasSelection ? 'bg-blue-600 text-white' : ''}>{mockSelection.selectedText}</span>{`
begin
    process(clk, rst)
    begin
        if rst = '1' then
            data_out <= (others => '0');
        elsif rising_edge(clk) then
            data_out <= data_in;
        end if;
    end process;
end Behavioral;`}
          </pre>
        </div>

        {/* Action Buttons */}
        <ActionButtons
          hasSelection={hasSelection}
          isValidSelection={isValidSelection}
          selection={currentSelection}
          activeTab={activeTab}
          onExplain={handleExplain}
          onModify={handleModifyRequest}
          isLoading={isLoading}
          position={{ top: 150, left: 300 }}
        />
      </div>

      {/* Selection Info */}
      {hasSelection && currentSelection && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-semibold mb-2">Current Selection</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Lines:</strong> {currentSelection.startLine}-{currentSelection.endLine}
            </div>
            <div>
              <strong>Characters:</strong> {currentSelection.selectedText.length}
            </div>
            <div className="md:col-span-2">
              <strong>Selected Text:</strong>
              <pre className="bg-white p-2 rounded mt-1 text-xs overflow-x-auto">
                {currentSelection.selectedText}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Output Log */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-4">Action Log</h3>
        
        {output.length === 0 ? (
          <p className="text-gray-500 italic">No actions performed yet. Try selecting code and using the action buttons!</p>
        ) : (
          <div className="space-y-2">
            {output.map((entry, index) => (
              <div key={index} className="bg-white p-2 rounded border text-sm">
                <span className="text-gray-500 text-xs">
                  {new Date().toLocaleTimeString()}
                </span>
                <div className="mt-1">{entry}</div>
              </div>
            ))}
          </div>
        )}
        
        {output.length > 0 && (
          <button
            onClick={() => setOutput([])}
            className="mt-4 px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 rounded transition-colors"
          >
            Clear Log
          </button>
        )}
      </div>

      {/* Modification Modal */}
      <ModificationModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleModifySubmit}
        selection={currentSelection}
        activeTab={activeTab}
        isLoading={isLoading}
      />

      {/* Instructions */}
      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-2">How to Use</h3>
        <ol className="list-decimal list-inside space-y-1 text-sm">
          <li>Check "Has Selection" to simulate selecting code in the editor</li>
          <li>Check "Valid Selection" to enable the action buttons</li>
          <li>Click "Explain Code" to see how code explanation works</li>
          <li>Click "Modify Code" to open the modification modal</li>
          <li>Try keyboard shortcuts: Ctrl+E (explain), Ctrl+M (modify), Esc (close modal)</li>
          <li>Toggle "Loading State" to see how buttons behave during AI operations</li>
        </ol>
      </div>
    </div>
  );
};

export default ActionButtonsDemo;