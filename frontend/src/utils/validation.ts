/**
 * Comprehensive input validation and sanitization utilities
 * Provides client-side validation for all user inputs and AI API calls
 */

import { 
  GenerateCodeRequest, 
  ExplainCodeRequest, 
  ModifyCodeRequest 
} from '../types/ai';

// Validation error types
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// VHDL-specific validation patterns
const VHDL_KEYWORDS = [
  'entity', 'architecture', 'begin', 'end', 'signal', 'port', 'map',
  'component', 'library', 'use', 'std_logic', 'std_logic_vector',
  'process', 'if', 'then', 'else', 'elsif', 'case', 'when', 'others',
  'for', 'loop', 'while', 'wait', 'rising_edge', 'falling_edge',
  'variable', 'constant', 'type', 'subtype', 'package', 'function',
  'procedure', 'generic', 'configuration', 'block', 'generate'
];

const VHDL_OPERATORS = ['<=', '=>', ':=', '=', '/=', '<', '>', '>=', 'and', 'or', 'not', 'xor', 'nand', 'nor'];

// Dangerous patterns that should be sanitized
const DANGEROUS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /data:text\/html/gi,
  /vbscript:/gi,
  /<iframe\b[^>]*>/gi,
  /<object\b[^>]*>/gi,
  /<embed\b[^>]*>/gi,
  /<link\b[^>]*>/gi,
  /<meta\b[^>]*>/gi,
];

// SQL injection patterns
const SQL_INJECTION_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
  /(--|\/\*|\*\/|;|'|"|`)/g,
];

// Common validation rules
export const ValidationRules = {
  PROMPT_MIN_LENGTH: 10,
  PROMPT_MAX_LENGTH: 5000,
  CODE_MIN_LENGTH: 1,
  CODE_MAX_LENGTH: 10000,
  MODIFICATION_PROMPT_MIN_LENGTH: 5,
  MODIFICATION_PROMPT_MAX_LENGTH: 1000,
  MODEL_NAME_MAX_LENGTH: 100,
  CONTEXT_MAX_LENGTH: 2000,
  USER_ID_MAX_LENGTH: 100,
  SESSION_ID_MAX_LENGTH: 100,
} as const;

/**
 * Sanitizes input text by removing dangerous patterns
 */
export const sanitizeInput = (input: string): string => {
  if (!input || typeof input !== 'string') {
    return '';
  }

  let sanitized = input;

  // Remove dangerous HTML/JS patterns
  DANGEROUS_PATTERNS.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '');
  });

  // Remove potential SQL injection patterns (basic protection)
  SQL_INJECTION_PATTERNS.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '');
  });

  // Normalize whitespace
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  return sanitized;
};

/**
 * Validates if text contains basic VHDL syntax
 */
export const isValidVHDLSyntax = (code: string): boolean => {
  if (!code || typeof code !== 'string') {
    return false;
  }

  const normalizedCode = code.toLowerCase().trim();
  
  // Empty code is not valid
  if (normalizedCode.length === 0) {
    return false;
  }

  // Check for at least one VHDL keyword
  const hasVHDLKeyword = VHDL_KEYWORDS.some(keyword => 
    normalizedCode.includes(keyword.toLowerCase())
  );

  // Check for basic VHDL structure patterns
  const hasEntityOrArchitecture = /\b(entity|architecture)\b/i.test(code);
  const hasBeginEnd = /\bbegin\b.*\bend\b/is.test(code);
  const hasSignalOrPort = /\b(signal|port)\b/i.test(code);

  // Basic validation: should have VHDL keywords and some structure
  return hasVHDLKeyword && (hasEntityOrArchitecture || hasBeginEnd || hasSignalOrPort);
};

/**
 * Validates VHDL code for common syntax errors
 */
export const validateVHDLCode = (code: string): ValidationResult => {
  const errors: ValidationError[] = [];

  if (!code || typeof code !== 'string') {
    errors.push({
      field: 'code',
      message: 'Code cannot be empty',
      code: 'REQUIRED'
    });
    return { isValid: false, errors };
  }

  const trimmedCode = code.trim();

  // Length validation
  if (trimmedCode.length < ValidationRules.CODE_MIN_LENGTH) {
    errors.push({
      field: 'code',
      message: `Code must be at least ${ValidationRules.CODE_MIN_LENGTH} character long`,
      code: 'MIN_LENGTH'
    });
  }

  if (trimmedCode.length > ValidationRules.CODE_MAX_LENGTH) {
    errors.push({
      field: 'code',
      message: `Code must be less than ${ValidationRules.CODE_MAX_LENGTH} characters`,
      code: 'MAX_LENGTH'
    });
  }

  // Basic VHDL syntax validation
  if (!isValidVHDLSyntax(trimmedCode)) {
    errors.push({
      field: 'code',
      message: 'Code does not appear to contain valid VHDL syntax',
      code: 'INVALID_VHDL_SYNTAX'
    });
  }

  // Check for balanced parentheses and brackets
  const parenthesesBalance = checkBalancedDelimiters(trimmedCode, '(', ')');
  if (!parenthesesBalance.isBalanced) {
    errors.push({
      field: 'code',
      message: 'Unbalanced parentheses in code',
      code: 'UNBALANCED_PARENTHESES'
    });
  }

  // Check for common VHDL syntax errors
  const syntaxErrors = checkVHDLSyntaxErrors(trimmedCode);
  errors.push(...syntaxErrors);

  return { isValid: errors.length === 0, errors };
};

/**
 * Validates natural language prompt
 */
export const validatePrompt = (prompt: string): ValidationResult => {
  const errors: ValidationError[] = [];

  if (!prompt || typeof prompt !== 'string') {
    errors.push({
      field: 'prompt',
      message: 'Prompt cannot be empty',
      code: 'REQUIRED'
    });
    return { isValid: false, errors };
  }

  const trimmedPrompt = prompt.trim();

  // Length validation
  if (trimmedPrompt.length < ValidationRules.PROMPT_MIN_LENGTH) {
    errors.push({
      field: 'prompt',
      message: `Prompt must be at least ${ValidationRules.PROMPT_MIN_LENGTH} characters long`,
      code: 'MIN_LENGTH'
    });
  }

  if (trimmedPrompt.length > ValidationRules.PROMPT_MAX_LENGTH) {
    errors.push({
      field: 'prompt',
      message: `Prompt must be less than ${ValidationRules.PROMPT_MAX_LENGTH} characters`,
      code: 'MAX_LENGTH'
    });
  }

  // Content validation
  if (trimmedPrompt.length >= ValidationRules.PROMPT_MIN_LENGTH) {
    // Check for meaningful content (not just repeated characters)
    const uniqueChars = new Set(trimmedPrompt.toLowerCase().replace(/\s/g, '')).size;
    if (uniqueChars < 5) {
      errors.push({
        field: 'prompt',
        message: 'Prompt should contain meaningful description',
        code: 'INSUFFICIENT_CONTENT'
      });
    }

    // Check for excessive repetition
    const words = trimmedPrompt.toLowerCase().split(/\s+/);
    const wordCounts = words.reduce((acc, word) => {
      acc[word] = (acc[word] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const maxWordCount = Math.max(...Object.values(wordCounts));
    if (maxWordCount > words.length * 0.3) {
      errors.push({
        field: 'prompt',
        message: 'Prompt contains excessive repetition',
        code: 'EXCESSIVE_REPETITION'
      });
    }
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * Validates AI model selection
 */
export const validateModel = (model: string): ValidationResult => {
  const errors: ValidationError[] = [];

  if (!model || typeof model !== 'string') {
    errors.push({
      field: 'model',
      message: 'AI model must be selected',
      code: 'REQUIRED'
    });
    return { isValid: false, errors };
  }

  const trimmedModel = model.trim();

  if (trimmedModel.length === 0) {
    errors.push({
      field: 'model',
      message: 'AI model must be selected',
      code: 'REQUIRED'
    });
  }

  if (trimmedModel.length > ValidationRules.MODEL_NAME_MAX_LENGTH) {
    errors.push({
      field: 'model',
      message: `Model name is too long (max ${ValidationRules.MODEL_NAME_MAX_LENGTH} characters)`,
      code: 'MAX_LENGTH'
    });
  }

  // Basic format validation (alphanumeric, hyphens, underscores, dots)
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmedModel)) {
    errors.push({
      field: 'model',
      message: 'Model name contains invalid characters',
      code: 'INVALID_FORMAT'
    });
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * Validates modification prompt
 */
export const validateModificationPrompt = (prompt: string): ValidationResult => {
  const errors: ValidationError[] = [];

  if (!prompt || typeof prompt !== 'string') {
    errors.push({
      field: 'modificationPrompt',
      message: 'Modification instructions cannot be empty',
      code: 'REQUIRED'
    });
    return { isValid: false, errors };
  }

  const trimmedPrompt = prompt.trim();

  // Length validation
  if (trimmedPrompt.length < ValidationRules.MODIFICATION_PROMPT_MIN_LENGTH) {
    errors.push({
      field: 'modificationPrompt',
      message: `Modification instructions must be at least ${ValidationRules.MODIFICATION_PROMPT_MIN_LENGTH} characters long`,
      code: 'MIN_LENGTH'
    });
  }

  if (trimmedPrompt.length > ValidationRules.MODIFICATION_PROMPT_MAX_LENGTH) {
    errors.push({
      field: 'modificationPrompt',
      message: `Modification instructions must be less than ${ValidationRules.MODIFICATION_PROMPT_MAX_LENGTH} characters`,
      code: 'MAX_LENGTH'
    });
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * Validates complete generate code request
 */
export const validateGenerateCodeRequest = (request: GenerateCodeRequest): ValidationResult => {
  const errors: ValidationError[] = [];

  // Validate prompt
  const promptValidation = validatePrompt(request.prompt);
  errors.push(...promptValidation.errors);

  // Validate model
  const modelValidation = validateModel(request.model);
  errors.push(...modelValidation.errors);

  // Validate optional fields
  if (request.context && request.context.length > ValidationRules.CONTEXT_MAX_LENGTH) {
    errors.push({
      field: 'context',
      message: `Context must be less than ${ValidationRules.CONTEXT_MAX_LENGTH} characters`,
      code: 'MAX_LENGTH'
    });
  }

  if (request.userId && request.userId.length > ValidationRules.USER_ID_MAX_LENGTH) {
    errors.push({
      field: 'userId',
      message: `User ID must be less than ${ValidationRules.USER_ID_MAX_LENGTH} characters`,
      code: 'MAX_LENGTH'
    });
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * Validates complete explain code request
 */
export const validateExplainCodeRequest = (request: ExplainCodeRequest): ValidationResult => {
  const errors: ValidationError[] = [];

  // Validate code
  const codeValidation = validateVHDLCode(request.code);
  errors.push(...codeValidation.errors);

  // Validate model
  const modelValidation = validateModel(request.model);
  errors.push(...modelValidation.errors);

  // Validate optional fields
  if (request.context && request.context.length > ValidationRules.CONTEXT_MAX_LENGTH) {
    errors.push({
      field: 'context',
      message: `Context must be less than ${ValidationRules.CONTEXT_MAX_LENGTH} characters`,
      code: 'MAX_LENGTH'
    });
  }

  return { isValid: errors.length === 0, errors };
};

/**
 * Validates complete modify code request
 */
export const validateModifyCodeRequest = (request: ModifyCodeRequest): ValidationResult => {
  const errors: ValidationError[] = [];

  // Validate original code
  const codeValidation = validateVHDLCode(request.originalCode);
  errors.push(...codeValidation.errors.map(error => ({
    ...error,
    field: 'originalCode'
  })));

  // Validate modification prompt
  const promptValidation = validateModificationPrompt(request.modificationPrompt);
  errors.push(...promptValidation.errors);

  // Validate model
  const modelValidation = validateModel(request.model);
  errors.push(...modelValidation.errors);

  return { isValid: errors.length === 0, errors };
};

/**
 * Sanitizes and validates API request data
 */
export const sanitizeAndValidateRequest = <T extends Record<string, any>>(
  request: T,
  validator: (req: T) => ValidationResult
): { sanitized: T; validation: ValidationResult } => {
  // Create sanitized copy
  const sanitized = { ...request };

  // Sanitize string fields
  Object.keys(sanitized).forEach(key => {
    if (typeof sanitized[key] === 'string') {
      sanitized[key] = sanitizeInput(sanitized[key]);
    }
  });

  // Validate sanitized request
  const validation = validator(sanitized);

  return { sanitized, validation };
};

// Helper functions

/**
 * Checks if delimiters are balanced in code
 */
function checkBalancedDelimiters(code: string, open: string, close: string): { isBalanced: boolean; position?: number } {
  let count = 0;
  let position = 0;

  for (let i = 0; i < code.length; i++) {
    if (code[i] === open) {
      count++;
    } else if (code[i] === close) {
      count--;
      if (count < 0) {
        return { isBalanced: false, position: i };
      }
    }
    position = i;
  }

  return { isBalanced: count === 0, position: count !== 0 ? position : undefined };
}

/**
 * Checks for common VHDL syntax errors
 */
function checkVHDLSyntaxErrors(code: string): ValidationError[] {
  const errors: ValidationError[] = [];
  const lines = code.split('\n');

  lines.forEach((line, index) => {
    const trimmedLine = line.trim().toLowerCase();
    
    // Skip empty lines and comments
    if (trimmedLine.length === 0 || trimmedLine.startsWith('--')) {
      return;
    }

    // Check for missing semicolons (basic check)
    if (trimmedLine.includes(':=') || trimmedLine.includes('<=')) {
      if (!trimmedLine.endsWith(';') && !trimmedLine.endsWith('then') && !trimmedLine.endsWith('loop')) {
        errors.push({
          field: 'code',
          message: `Line ${index + 1}: Statement may be missing semicolon`,
          code: 'MISSING_SEMICOLON'
        });
      }
    }

    // Check for unmatched quotes
    const singleQuotes = (line.match(/'/g) || []).length;
    const doubleQuotes = (line.match(/"/g) || []).length;
    
    if (singleQuotes % 2 !== 0) {
      errors.push({
        field: 'code',
        message: `Line ${index + 1}: Unmatched single quote`,
        code: 'UNMATCHED_QUOTE'
      });
    }
    
    if (doubleQuotes % 2 !== 0) {
      errors.push({
        field: 'code',
        message: `Line ${index + 1}: Unmatched double quote`,
        code: 'UNMATCHED_QUOTE'
      });
    }
  });

  return errors;
}

/**
 * Creates a validation error message for display
 */
export const formatValidationErrors = (errors: ValidationError[]): string => {
  if (errors.length === 0) {
    return '';
  }

  if (errors.length === 1) {
    return errors[0].message;
  }

  return `Multiple validation errors:\n${errors.map(error => `• ${error.message}`).join('\n')}`;
};

/**
 * Checks if validation errors contain specific error codes
 */
export const hasValidationError = (errors: ValidationError[], code: string): boolean => {
  return errors.some(error => error.code === code);
};