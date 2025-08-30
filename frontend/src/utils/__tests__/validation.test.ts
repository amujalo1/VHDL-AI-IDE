/**
 * Tests for validation utilities
 */

import {
  sanitizeInput,
  isValidVHDLSyntax,
  validateVHDLCode,
  validatePrompt,
  validateModel,
  validateModificationPrompt,
  validateGenerateCodeRequest,
  validateExplainCodeRequest,
  validateModifyCodeRequest,
  sanitizeAndValidateRequest,
  formatValidationErrors,
  hasValidationError,
  ValidationRules
} from '../validation';

describe('sanitizeInput', () => {
  it('should remove dangerous HTML patterns', () => {
    const input = '<script>alert("xss")</script>Hello World';
    const result = sanitizeInput(input);
    expect(result).toBe('Hello World');
  });

  it('should remove JavaScript URLs', () => {
    const input = 'javascript:alert("xss")';
    const result = sanitizeInput(input);
    expect(result).toBe('');
  });

  it('should remove SQL injection patterns', () => {
    const input = 'SELECT * FROM users; DROP TABLE users;';
    const result = sanitizeInput(input);
    expect(result).toBe('');
  });

  it('should normalize whitespace', () => {
    const input = '  Hello    World  \n\n  ';
    const result = sanitizeInput(input);
    expect(result).toBe('Hello World');
  });

  it('should handle empty input', () => {
    expect(sanitizeInput('')).toBe('');
    expect(sanitizeInput(null as any)).toBe('');
    expect(sanitizeInput(undefined as any)).toBe('');
  });
});

describe('isValidVHDLSyntax', () => {
  it('should validate basic VHDL entity', () => {
    const vhdl = `
      entity test_entity is
        port (
          clk : in std_logic;
          data : out std_logic_vector(7 downto 0)
        );
      end entity;
    `;
    expect(isValidVHDLSyntax(vhdl)).toBe(true);
  });

  it('should validate VHDL architecture', () => {
    const vhdl = `
      architecture behavioral of test_entity is
      begin
        process(clk)
        begin
          if rising_edge(clk) then
            data <= "00000000";
          end if;
        end process;
      end architecture;
    `;
    expect(isValidVHDLSyntax(vhdl)).toBe(true);
  });

  it('should validate simple signal assignment', () => {
    const vhdl = 'signal test : std_logic := "0";';
    expect(isValidVHDLSyntax(vhdl)).toBe(true);
  });

  it('should reject non-VHDL code', () => {
    const nonVhdl = 'console.log("Hello World");';
    expect(isValidVHDLSyntax(nonVhdl)).toBe(false);
  });

  it('should reject empty code', () => {
    expect(isValidVHDLSyntax('')).toBe(false);
    expect(isValidVHDLSyntax('   ')).toBe(false);
  });
});

describe('validateVHDLCode', () => {
  it('should validate correct VHDL code', () => {
    const vhdl = `
      entity counter is
        port (
          clk : in std_logic;
          count : out integer
        );
      end entity;
    `;
    const result = validateVHDLCode(vhdl);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should detect missing semicolons', () => {
    const vhdl = `
      signal test : std_logic := '0'
      signal test2 : std_logic := '1';
    `;
    const result = validateVHDLCode(vhdl);
    expect(result.errors.some(e => e.code === 'MISSING_SEMICOLON')).toBe(true);
  });

  it('should detect unmatched quotes', () => {
    const vhdl = `signal test : std_logic := '0;`;
    const result = validateVHDLCode(vhdl);
    expect(result.errors.some(e => e.code === 'UNMATCHED_QUOTE')).toBe(true);
  });

  it('should detect unbalanced parentheses', () => {
    const vhdl = `
      entity test is
        port (
          clk : in std_logic
        ;
      end entity;
    `;
    const result = validateVHDLCode(vhdl);
    expect(result.errors.some(e => e.code === 'UNBALANCED_PARENTHESES')).toBe(true);
  });

  it('should validate code length limits', () => {
    const shortCode = 'a';
    const result = validateVHDLCode(shortCode);
    expect(result.errors.some(e => e.code === 'INVALID_VHDL_SYNTAX')).toBe(true);
  });

  it('should handle empty code', () => {
    const result = validateVHDLCode('');
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'REQUIRED')).toBe(true);
  });
});

describe('validatePrompt', () => {
  it('should validate good prompts', () => {
    const prompt = 'Create a 4-bit counter with synchronous reset and enable signal';
    const result = validatePrompt(prompt);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject short prompts', () => {
    const prompt = 'short';
    const result = validatePrompt(prompt);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'MIN_LENGTH')).toBe(true);
  });

  it('should reject long prompts', () => {
    const prompt = 'a'.repeat(ValidationRules.PROMPT_MAX_LENGTH + 1);
    const result = validatePrompt(prompt);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'MAX_LENGTH')).toBe(true);
  });

  it('should reject prompts with insufficient content', () => {
    const prompt = 'aaaaaaaaaa'; // 10 characters but not meaningful
    const result = validatePrompt(prompt);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'INSUFFICIENT_CONTENT')).toBe(true);
  });

  it('should reject prompts with excessive repetition', () => {
    const prompt = 'test test test test test test test test test test';
    const result = validatePrompt(prompt);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'EXCESSIVE_REPETITION')).toBe(true);
  });

  it('should handle empty prompts', () => {
    const result = validatePrompt('');
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'REQUIRED')).toBe(true);
  });
});

describe('validateModel', () => {
  it('should validate correct model names', () => {
    const validModels = ['gpt-4', 'claude-3', 'groq_llama', 'model.v1.0'];
    validModels.forEach(model => {
      const result = validateModel(model);
      expect(result.isValid).toBe(true);
    });
  });

  it('should reject invalid model names', () => {
    const invalidModels = ['model with spaces', 'model@invalid', 'model#hash'];
    invalidModels.forEach(model => {
      const result = validateModel(model);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_FORMAT')).toBe(true);
    });
  });

  it('should reject empty model names', () => {
    const result = validateModel('');
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'REQUIRED')).toBe(true);
  });
});

describe('validateModificationPrompt', () => {
  it('should validate good modification prompts', () => {
    const prompt = 'Add a reset signal to the counter';
    const result = validateModificationPrompt(prompt);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject short modification prompts', () => {
    const prompt = 'fix';
    const result = validateModificationPrompt(prompt);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'MIN_LENGTH')).toBe(true);
  });

  it('should reject long modification prompts', () => {
    const prompt = 'a'.repeat(ValidationRules.MODIFICATION_PROMPT_MAX_LENGTH + 1);
    const result = validateModificationPrompt(prompt);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.code === 'MAX_LENGTH')).toBe(true);
  });
});

describe('validateGenerateCodeRequest', () => {
  it('should validate complete request', () => {
    const request = {
      prompt: 'Create a simple AND gate with two inputs',
      model: 'gpt-4',
      context: 'Educational example',
      userId: 'user123'
    };
    const result = validateGenerateCodeRequest(request);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should validate minimal request', () => {
    const request = {
      prompt: 'Create a simple OR gate with two inputs',
      model: 'claude-3'
    };
    const result = validateGenerateCodeRequest(request);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject request with invalid prompt', () => {
    const request = {
      prompt: 'short',
      model: 'gpt-4'
    };
    const result = validateGenerateCodeRequest(request);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.field === 'prompt')).toBe(true);
  });

  it('should reject request with invalid model', () => {
    const request = {
      prompt: 'Create a simple AND gate with two inputs',
      model: 'invalid model name'
    };
    const result = validateGenerateCodeRequest(request);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.field === 'model')).toBe(true);
  });
});

describe('validateExplainCodeRequest', () => {
  it('should validate complete request', () => {
    const request = {
      code: 'entity test is port(clk : in std_logic); end entity;',
      model: 'gpt-4',
      context: 'Learning VHDL'
    };
    const result = validateExplainCodeRequest(request);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject request with invalid code', () => {
    const request = {
      code: 'console.log("not vhdl");',
      model: 'gpt-4'
    };
    const result = validateExplainCodeRequest(request);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.field === 'code')).toBe(true);
  });
});

describe('validateModifyCodeRequest', () => {
  it('should validate complete request', () => {
    const request = {
      originalCode: 'entity test is port(clk : in std_logic); end entity;',
      modificationPrompt: 'Add a reset signal',
      model: 'gpt-4'
    };
    const result = validateModifyCodeRequest(request);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject request with invalid modification prompt', () => {
    const request = {
      originalCode: 'entity test is port(clk : in std_logic); end entity;',
      modificationPrompt: 'fix',
      model: 'gpt-4'
    };
    const result = validateModifyCodeRequest(request);
    expect(result.isValid).toBe(false);
    expect(result.errors.some(e => e.field === 'modificationPrompt')).toBe(true);
  });
});

describe('sanitizeAndValidateRequest', () => {
  it('should sanitize and validate request', () => {
    const request = {
      prompt: '  Create a counter <script>alert("xss")</script>  ',
      model: 'gpt-4'
    };
    
    const { sanitized, validation } = sanitizeAndValidateRequest(request, validateGenerateCodeRequest);
    
    expect(sanitized.prompt).toBe('Create a counter');
    expect(validation.isValid).toBe(true);
  });

  it('should return validation errors for invalid request', () => {
    const request = {
      prompt: 'short',
      model: 'invalid model'
    };
    
    const { sanitized, validation } = sanitizeAndValidateRequest(request, validateGenerateCodeRequest);
    
    expect(validation.isValid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
  });
});

describe('formatValidationErrors', () => {
  it('should format single error', () => {
    const errors = [
      { field: 'prompt', message: 'Prompt is too short', code: 'MIN_LENGTH' }
    ];
    const result = formatValidationErrors(errors);
    expect(result).toBe('Prompt is too short');
  });

  it('should format multiple errors', () => {
    const errors = [
      { field: 'prompt', message: 'Prompt is too short', code: 'MIN_LENGTH' },
      { field: 'model', message: 'Model is required', code: 'REQUIRED' }
    ];
    const result = formatValidationErrors(errors);
    expect(result).toContain('Multiple validation errors:');
    expect(result).toContain('• Prompt is too short');
    expect(result).toContain('• Model is required');
  });

  it('should handle empty errors', () => {
    const result = formatValidationErrors([]);
    expect(result).toBe('');
  });
});

describe('hasValidationError', () => {
  const errors = [
    { field: 'prompt', message: 'Prompt is too short', code: 'MIN_LENGTH' },
    { field: 'model', message: 'Model is required', code: 'REQUIRED' }
  ];

  it('should find existing error code', () => {
    expect(hasValidationError(errors, 'MIN_LENGTH')).toBe(true);
    expect(hasValidationError(errors, 'REQUIRED')).toBe(true);
  });

  it('should not find non-existing error code', () => {
    expect(hasValidationError(errors, 'MAX_LENGTH')).toBe(false);
    expect(hasValidationError(errors, 'INVALID_FORMAT')).toBe(false);
  });

  it('should handle empty errors', () => {
    expect(hasValidationError([], 'MIN_LENGTH')).toBe(false);
  });
});