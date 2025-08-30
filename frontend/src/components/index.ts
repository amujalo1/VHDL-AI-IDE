/**
 * Component exports for easier importing
 */

// Layout Components
export { default as MainLayout } from './layout/MainLayout'

// View Components  
export { default as IDEView } from './views/IDEView'

// Prompt Components
export { 
  PromptInput, 
  AIModelSelector, 
  GenerateButton, 
  PromptInputPanel 
} from './prompt'

// Output Components
export {
  OutputPanel,
  OutputEntryComponent,
  OutputHeader,
  OutputFilter,
  CodeBlock
} from './output'

// Demo Components
export { OutputDemo } from './output/OutputDemo'

// Common Components
export { LoadingSpinner } from './common/LoadingSpinner'
export { default as LoadingSuspense } from './common/LoadingSuspense'
export { default as LazyComponentWrapper } from './common/LazyComponentWrapper'