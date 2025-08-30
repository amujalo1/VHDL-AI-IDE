/**
 * VHDL Code Validator Component
 * Provides real-time validation feedback for VHDL code in the Monaco Editor
 */

import React, { useEffect, useState } from 'react';
import { validateVHDLCode, formatValidationErrors, ValidationError } from '../../utils/validation';

interface VHDLValidatorProps {
  code: string;
  onValidationChange?: (isValid: boolean, errors: ValidationError[]) => void;
  showInline?: boolean;
  className?: string;
}

interface ValidationStatus {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

const VHDLValidator: React.FC<VHDLValidatorProps> = ({
  code,
  onValidationChange,
  showInline = true,
  className = ""
}) => {
  const [validationStatus, setValidationStatus] = useState<ValidationStatus>({
    isValid: true,
    errors: [],
    warnings: []
  });

  useEffect(() => {
    // Debounce validation to avoid excessive calls
    const timeoutId = setTimeout(() => {
      if (code.trim().length === 0) {
        const emptyStatus = { isValid: true, errors: [], warnings: [] };
        setValidationStatus(emptyStatus);
        onValidationChange?.(true, []);
        return;
      }

      const validation = validateVHDLCode(code);
      
      // Separate errors from warnings
      const errors = validation.errors.filter(error => 
        ['REQUIRED', 'MIN_LENGTH', 'MAX_LENGTH', 'INVALID_VHDL_SYNTAX', 'UNBALANCED_PARENTHESES'].includes(error.code)
      );
      
      const warnings = validation.errors.filter(error => 
        ['MISSING_SEMICOLON', 'UNMATCHED_QUOTE'].includes(error.code)
      );

      const status = {
        isValid: errors.length === 0,
        errors,
        warnings
      };

      setValidationStatus(status);
      onValidationChange?.(status.isValid, validation.errors);
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [code, onValidationChange]);

  if (!showInline || (validationStatus.errors.length === 0 && validationStatus.warnings.length === 0)) {
    return null;
  }

  return (
    <div className={`vhdl-validator ${className}`}>
      {/* Errors */}
      {validationStatus.errors.length > 0 && (
        <div className="validation-errors mb-2">
          <div className="flex items-center text-red-600 text-sm font-medium mb-1">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {validationStatus.errors.length} Error{validationStatus.errors.length > 1 ? 's' : ''}
          </div>
          <ul className="list-none space-y-1">
            {validationStatus.errors.map((error, index) => (
              <li key={index} className="text-red-600 text-xs pl-5">
                • {error.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {validationStatus.warnings.length > 0 && (
        <div className="validation-warnings">
          <div className="flex items-center text-orange-600 text-sm font-medium mb-1">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            {validationStatus.warnings.length} Warning{validationStatus.warnings.length > 1 ? 's' : ''}
          </div>
          <ul className="list-none space-y-1">
            {validationStatus.warnings.map((warning, index) => (
              <li key={index} className="text-orange-600 text-xs pl-5">
                • {warning.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default VHDLValidator;

// Hook for using VHDL validation in other components
export const useVHDLValidation = (code: string) => {
  const [validationStatus, setValidationStatus] = useState<ValidationStatus>({
    isValid: true,
    errors: [],
    warnings: []
  });

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (code.trim().length === 0) {
        setValidationStatus({ isValid: true, errors: [], warnings: [] });
        return;
      }

      const validation = validateVHDLCode(code);
      
      const errors = validation.errors.filter(error => 
        ['REQUIRED', 'MIN_LENGTH', 'MAX_LENGTH', 'INVALID_VHDL_SYNTAX', 'UNBALANCED_PARENTHESES'].includes(error.code)
      );
      
      const warnings = validation.errors.filter(error => 
        ['MISSING_SEMICOLON', 'UNMATCHED_QUOTE'].includes(error.code)
      );

      setValidationStatus({
        isValid: errors.length === 0,
        errors,
        warnings
      });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [code]);

  return validationStatus;
};

// Validation status indicator component
export const ValidationStatusIndicator: React.FC<{
  isValid: boolean;
  errorCount: number;
  warningCount: number;
  className?: string;
}> = ({ isValid, errorCount, warningCount, className = "" }) => {
  if (isValid && warningCount === 0) {
    return (
      <div className={`flex items-center text-green-600 text-sm ${className}`}>
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        Valid VHDL
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-2 text-sm ${className}`}>
      {errorCount > 0 && (
        <span className="flex items-center text-red-600">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {errorCount} error{errorCount > 1 ? 's' : ''}
        </span>
      )}
      {warningCount > 0 && (
        <span className="flex items-center text-orange-600">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          {warningCount} warning{warningCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
};