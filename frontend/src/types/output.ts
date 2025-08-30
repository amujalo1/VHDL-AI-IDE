/**
 * Output panel and response display types
 */

// Output Entry Types
export interface OutputEntry {
  id: string;
  type: OutputType;
  content: string;
  timestamp: Date;
  model?: string;
  duration?: number;
  metadata?: OutputMetadata;
}

export type OutputType = 'success' | 'error' | 'explanation' | 'modification' | 'generation' | 'info' | 'warning';

// Output Metadata
export interface OutputMetadata {
  operation?: string;
  codeLength?: number;
  tokensUsed?: number;
  processingTime?: number;
  model?: string;
  provider?: string;
}

// Output Display Configuration
export interface OutputDisplayConfig {
  maxEntries: number;
  autoScroll: boolean;
  showTimestamps: boolean;
  showMetadata: boolean;
  groupByType: boolean;
  enableSearch: boolean;
}

// Output Filter Options
export interface OutputFilter {
  types: OutputType[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  searchQuery?: string;
  model?: string;
}

// Output Export Options
export interface OutputExportOptions {
  format: 'json' | 'txt' | 'html' | 'markdown';
  includeMetadata: boolean;
  includeTimestamps: boolean;
  filter?: OutputFilter;
}

// Formatted Output for Display
export interface FormattedOutput extends OutputEntry {
  formattedContent: string;
  formattedTimestamp: string;
  icon: string;
  colorClass: string;
  isExpandable: boolean;
  isExpanded?: boolean;
}