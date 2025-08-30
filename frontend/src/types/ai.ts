/**
 * AI-related types for VHDL AI IDE
 * Covers AI models, requests, and responses for code generation, explanation, and modification
 */

// AI Model Types
export interface AIModel {
  id: string;
  name: string;
  provider: string;
  isAvailable: boolean;
}

export interface AIProvider {
  id: string;
  name: string;
  models: AIModel[];
  isHealthy: boolean;
}

// Code Generation Types
export interface GenerateCodeRequest {
  prompt: string;
  model: string;
  userId?: string;
}

export interface GenerateCodeResponse {
  success: boolean;
  data?: GenerateCodeData;
  error?: string;
}

export interface GenerateCodeData {
  design: string;
  testbench: string;
  model: string;
}

// Code Explanation Types
export interface ExplainCodeRequest {
  code: string;
  model: string;
  context?: string;
}

export interface ExplainCodeResponse {
  success: boolean;
  data?: ExplainCodeData;
  error?: string;
}

export interface ExplainCodeData {
  explanation: string;
  model: string;
}

// Code Modification Types
export interface ModifyCodeRequest {
  originalCode: string;
  modificationPrompt: string;
  model: string;
  context?: string;
}

export interface ModifyCodeResponse {
  success: boolean;
  data?: ModifyCodeData;
  error?: string;
}

export interface ModifyCodeData {
  modifiedCode: string;
  model: string;
}

// AI Operation Types
export type AIOperationType = 'generate' | 'explain' | 'modify';

export interface AIOperation {
  id: string;
  type: AIOperationType;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
  model: string;
  timestamp: Date;
  duration?: number;
}

// AI Service Configuration
export interface AIServiceConfig {
  baseUrl: string;
  apiKey: string;
  timeout: number;
  retryAttempts: number;
  retryDelay: number;
}