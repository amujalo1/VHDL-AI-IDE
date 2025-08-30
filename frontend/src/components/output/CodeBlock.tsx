/**
 * Code Block Component
 * Displays code with syntax highlighting for VHDL and other languages
 */

import React, { useState } from 'react';

interface CodeBlockProps {
  code: string;
  language: string;
  showLineNumbers?: boolean;
  maxHeight?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  showLineNumbers = false,
  maxHeight = '300px',
}) => {
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  // Simple VHDL syntax highlighting
  const highlightVHDL = (code: string) => {
    const keywords = [
      'entity', 'architecture', 'begin', 'end', 'signal', 'port', 'map',
      'component', 'library', 'use', 'std_logic', 'std_logic_vector',
      'process', 'if', 'then', 'else', 'elsif', 'case', 'when', 'others',
      'for', 'loop', 'while', 'wait', 'rising_edge', 'falling_edge',
      'in', 'out', 'inout', 'buffer', 'downto', 'to', 'generate',
      'generic', 'constant', 'variable', 'type', 'subtype', 'range',
      'after', 'transport', 'inertial', 'assert', 'report', 'severity'
    ];

    const types = [
      'std_logic', 'std_logic_vector', 'integer', 'natural', 'positive',
      'boolean', 'bit', 'bit_vector', 'time', 'real', 'string'
    ];

    let highlighted = code;

    // Highlight comments
    highlighted = highlighted.replace(
      /--.*$/gm,
      '<span class="text-green-600 dark:text-green-400">$&</span>'
    );

    // Highlight strings
    highlighted = highlighted.replace(
      /"[^"]*"/g,
      '<span class="text-amber-600 dark:text-amber-400">$&</span>'
    );

    // Highlight keywords
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      highlighted = highlighted.replace(
        regex,
        '<span class="text-blue-600 dark:text-blue-400 font-semibold">$&</span>'
      );
    });

    // Highlight types
    types.forEach(type => {
      const regex = new RegExp(`\\b${type}\\b`, 'gi');
      highlighted = highlighted.replace(
        regex,
        '<span class="text-purple-600 dark:text-purple-400 font-medium">$&</span>'
      );
    });

    // Highlight operators
    highlighted = highlighted.replace(
      /(\<=|\=\>|\:\=|\=|\/\=|\<|\>|\<=|\>=)/g,
      '<span class="text-red-600 dark:text-red-400">$1</span>'
    );

    // Highlight numbers
    highlighted = highlighted.replace(
      /\b\d+\b/g,
      '<span class="text-orange-600 dark:text-orange-400">$&</span>'
    );

    return highlighted;
  };

  const getHighlightedCode = () => {
    if (language.toLowerCase() === 'vhdl') {
      return highlightVHDL(code);
    }
    return code; // Return plain text for other languages
  };

  const lines = code.split('\n');

  return (
    <div className="relative bg-gray-900 dark:bg-gray-950 rounded-lg overflow-hidden shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-2 bg-gray-800 dark:bg-gray-900 border-b border-gray-700">
        <span className="text-xs sm:text-sm text-gray-300 font-medium uppercase tracking-wide">
          {language}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center space-x-1 px-2 py-1 text-xs text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded transition-colors"
          title="Copy code"
        >
          {copySuccess ? (
            <>
              <span className="text-green-400">✓</span>
              <span className="hidden sm:inline">Copied!</span>
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span className="hidden sm:inline">Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code content */}
      <div 
        className="overflow-auto text-xs sm:text-sm scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800"
        style={{ maxHeight }}
      >
        <div className="flex min-w-0">
          {/* Line numbers */}
          {showLineNumbers && (
            <div className="flex-shrink-0 px-2 sm:px-3 py-3 bg-gray-800 dark:bg-gray-900 text-gray-500 text-right select-none border-r border-gray-700 min-w-[3rem]">
              {lines.map((_, index) => (
                <div key={index} className="leading-6 font-mono">
                  {index + 1}
                </div>
              ))}
            </div>
          )}

          {/* Code */}
          <div className="flex-1 p-3 min-w-0">
            <pre className="text-gray-100 leading-6 whitespace-pre-wrap break-words font-mono">
              <code
                dangerouslySetInnerHTML={{
                  __html: getHighlightedCode(),
                }}
              />
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};