# TypeScript Types Documentation

This directory contains all TypeScript interfaces and types for the VHDL AI IDE application.

## File Structure

- **`ai.ts`** - AI-related types for models, requests, and responses
- **`editor.ts`** - Editor-related types for Monaco Editor integration
- **`components.ts`** - Component prop interfaces for all major UI components
- **`error.ts`** - Error handling types and response formats
- **`output.ts`** - Output panel and response display types
- **`state.ts`** - State management interfaces for application data
- **`api.ts`** - API-related types for HTTP requests and responses
- **`validation.ts`** - Type validation and utility functions
- **`index.ts`** - Main export file for all types

## Usage Examples

### Importing Types

```typescript
// Import specific types
import { AIModel, GenerateCodeRequest } from '@/types';

// Import all types
import * as Types from '@/types';
```

### Component Props

```typescript
import { PromptInputPanelProps } from '@/types';

const PromptInputPanel: React.FC<PromptInputPanelProps> = ({
  onGenerate,
  isLoading,
  availableModels,
  selectedModel,
  onModelChange,
  prompt,
  onPromptChange
}) => {
  // Component implementation
};
```

### API Requests

```typescript
import { GenerateCodeRequest, GenerateCodeResponse } from '@/types';

const generateCode = async (request: GenerateCodeRequest): Promise<GenerateCodeResponse> => {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  return response.json();
};
```

### State Management

```typescript
import { AppState, AppStateActions } from '@/types';
import { create } from 'zustand';

const useAppStore = create<AppState & AppStateActions>((set, get) => ({
  // State implementation
}));
```

### Error Handling

```typescript
import { AppError, isAppError } from '@/types';

const handleError = (error: unknown) => {
  if (isAppError(error)) {
    console.error(`Error ${error.code}: ${error.message}`);
  }
};
```

### Validation

```typescript
import { validateAIModel, validateGenerateCodeRequest } from '@/types';

const processRequest = (data: unknown) => {
  if (validateGenerateCodeRequest(data)) {
    // data is now typed as GenerateCodeRequest
    console.log(data.prompt);
  }
};
```

## Type Categories

### Core Types
- AI models and providers
- Editor selections and configurations
- User preferences and settings

### Request/Response Types
- API request and response interfaces
- Error response formats
- Validation schemas

### UI Component Types
- Component prop interfaces
- Event handler types
- State management types

### Utility Types
- Generic helper types
- Validation functions
- Type guards and assertions

## Best Practices

1. **Always use TypeScript strict mode** - All types are designed for strict type checking
2. **Validate runtime data** - Use validation functions for data from external sources
3. **Use type guards** - Check types at runtime when dealing with unknown data
4. **Prefer interfaces over types** - For extensibility and better error messages
5. **Document complex types** - Add JSDoc comments for complex interfaces

## Requirements Coverage

This type system covers all requirements from the VHDL AI IDE specification:

- **Requirement 1.1-1.5**: Code generation types and interfaces
- **Requirement 2.1-2.5**: AI model selection and provider types
- **Requirement 3.1-3.5**: Code explanation types and interfaces
- **Requirement 4.1-4.5**: Code modification types and interfaces
- **Requirement 5.1-5.4**: Editor component and tab types
- **Requirement 6.1-6.4**: Output panel and display types
- **Requirement 7.1-7.5**: Loading states and responsive design types
- **Requirement 8.1-8.5**: Error handling and validation types