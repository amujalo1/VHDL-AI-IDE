/**
 * VHDL Language Configuration for Monaco Editor
 * Defines syntax highlighting, keywords, and tokenization rules for VHDL
 */

import { languages } from 'monaco-editor';

export const vhdlLanguageConfig: languages.IMonarchLanguage = {
  // Set defaultToken to invalid to see what you do not tokenize yet
  defaultToken: 'invalid',
  ignoreCase: true,

  keywords: [
    // VHDL Keywords
    'abs', 'access', 'after', 'alias', 'all', 'and', 'architecture', 'array',
    'assert', 'attribute', 'begin', 'block', 'body', 'buffer', 'bus',
    'case', 'component', 'configuration', 'constant', 'disconnect', 'downto',
    'else', 'elsif', 'end', 'entity', 'exit', 'file', 'for', 'function',
    'generate', 'generic', 'group', 'guarded', 'if', 'impure', 'in',
    'inertial', 'inout', 'is', 'label', 'library', 'linkage', 'literal',
    'loop', 'map', 'mod', 'nand', 'new', 'next', 'nor', 'not', 'null',
    'of', 'on', 'open', 'or', 'others', 'out', 'package', 'port',
    'postponed', 'procedure', 'process', 'pure', 'range', 'record',
    'register', 'reject', 'rem', 'report', 'return', 'rol', 'ror',
    'select', 'severity', 'signal', 'shared', 'sla', 'sll', 'sra',
    'srl', 'subtype', 'then', 'to', 'transport', 'type', 'unaffected',
    'units', 'until', 'use', 'variable', 'wait', 'when', 'while',
    'with', 'xnor', 'xor'
  ],

  typeKeywords: [
    'bit', 'bit_vector', 'boolean', 'character', 'integer', 'natural',
    'positive', 'real', 'string', 'time', 'std_logic', 'std_logic_vector',
    'std_ulogic', 'std_ulogic_vector', 'signed', 'unsigned'
  ],

  operators: [
    '=', '/=', '<', '<=', '>', '>=', '+', '-', '&', '*', '/', 'mod',
    'rem', '**', 'abs', 'not', 'and', 'or', 'nand', 'nor', 'xor',
    'xnor', 'sll', 'srl', 'sla', 'sra', 'rol', 'ror'
  ],

  // Common VHDL symbols
  symbols: /[=><!~?:&|+\-*\/\^%]+/,

  // Escape sequences
  escapes: /\\(?:[abfnrtv\\"']|x[0-9A-Fa-f]{1,4}|u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8})/,

  // The main tokenizer for VHDL
  tokenizer: {
    root: [
      // Identifiers and keywords
      [/[a-z_$][\w$]*/, {
        cases: {
          '@typeKeywords': 'keyword.type',
          '@keywords': 'keyword',
          '@default': 'identifier'
        }
      }],
      [/[A-Z][\w\$]*/, 'type.identifier'],  // Show class names nicely

      // Whitespace
      { include: '@whitespace' },

      // Delimiters and operators
      [/[{}()\[\]]/, '@brackets'],
      [/[<>](?!@symbols)/, '@brackets'],
      [/@symbols/, {
        cases: {
          '@operators': 'operator',
          '@default': ''
        }
      }],

      // Numbers
      [/\d*\.\d+([eE][\-+]?\d+)?/, 'number.float'],
      [/0[xX][0-9a-fA-F]+/, 'number.hex'],
      [/\d+/, 'number'],

      // Delimiter: after number because of .\d floats
      [/[;,.]/, 'delimiter'],

      // Strings
      [/"([^"\\]|\\.)*$/, 'string.invalid'],  // Non-terminated string
      [/"/, { token: 'string.quote', bracket: '@open', next: '@string' }],

      // Characters
      [/'[^\\']'/, 'string'],
      [/(')(@escapes)(')/, ['string', 'string.escape', 'string']],
      [/'/, 'string.invalid']
    ],

    comment: [
      [/[^\/*]+/, 'comment'],
      [/\/\*/, 'comment', '@push'],    // Nested comment
      ["\\*/", 'comment', '@pop'],
      [/[\/*]/, 'comment']
    ],

    string: [
      [/[^\\"]+/, 'string'],
      [/@escapes/, 'string.escape'],
      [/\\./, 'string.escape.invalid'],
      [/"/, { token: 'string.quote', bracket: '@close', next: '@pop' }]
    ],

    whitespace: [
      [/[ \t\r\n]+/, 'white'],
      [/--.*$/, 'comment'],
    ],
  },
};

export const vhdlLanguageConfiguration: languages.LanguageConfiguration = {
  comments: {
    lineComment: '--',
  },
  brackets: [
    ['{', '}'],
    ['[', ']'],
    ['(', ')']
  ],
  autoClosingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"', notIn: ['string'] },
    { open: "'", close: "'", notIn: ['string', 'comment'] }
  ],
  surroundingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"' },
    { open: "'", close: "'" }
  ],
  folding: {
    markers: {
      start: new RegExp('^\\s*--\\s*#?region\\b'),
      end: new RegExp('^\\s*--\\s*#?endregion\\b')
    }
  }
};

// VHDL Theme Configuration
export const vhdlTheme: languages.IStandaloneThemeData = {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: '0000FF', fontStyle: 'bold' },
    { token: 'keyword.type', foreground: '008080', fontStyle: 'bold' },
    { token: 'identifier', foreground: '000000' },
    { token: 'type.identifier', foreground: '267F99' },
    { token: 'operator', foreground: '000000' },
    { token: 'number', foreground: '098658' },
    { token: 'number.hex', foreground: '3030c0' },
    { token: 'number.float', foreground: '098658' },
    { token: 'string', foreground: 'A31515' },
    { token: 'string.escape', foreground: 'FF0000' },
    { token: 'comment', foreground: '008000', fontStyle: 'italic' },
    { token: 'delimiter', foreground: '000000' },
    { token: 'brackets', foreground: '000000' }
  ],
  colors: {
    'editor.foreground': '#000000',
    'editor.background': '#FFFFFF',
    'editor.selectionBackground': '#ADD6FF',
    'editor.lineHighlightBackground': '#F5F5F5',
    'editorCursor.foreground': '#000000',
    'editorWhitespace.foreground': '#BFBFBF'
  }
};

// Dark theme variant
export const vhdlDarkTheme: languages.IStandaloneThemeData = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: '569CD6', fontStyle: 'bold' },
    { token: 'keyword.type', foreground: '4EC9B0', fontStyle: 'bold' },
    { token: 'identifier', foreground: 'D4D4D4' },
    { token: 'type.identifier', foreground: '4FC1FF' },
    { token: 'operator', foreground: 'D4D4D4' },
    { token: 'number', foreground: 'B5CEA8' },
    { token: 'number.hex', foreground: 'B5CEA8' },
    { token: 'number.float', foreground: 'B5CEA8' },
    { token: 'string', foreground: 'CE9178' },
    { token: 'string.escape', foreground: 'D7BA7D' },
    { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
    { token: 'delimiter', foreground: 'D4D4D4' },
    { token: 'brackets', foreground: 'FFD700' }
  ],
  colors: {
    'editor.foreground': '#D4D4D4',
    'editor.background': '#1E1E1E',
    'editor.selectionBackground': '#264F78',
    'editor.lineHighlightBackground': '#2A2D2E',
    'editorCursor.foreground': '#AEAFAD',
    'editorWhitespace.foreground': '#404040'
  }
};