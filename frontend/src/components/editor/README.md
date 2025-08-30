# Dynamic Action Buttons

This directory contains the implementation of dynamic action buttons that appear when code is selected in the Monaco Editor. The action buttons provide context-sensitive functionality for explaining and modifying VHDL code using AI.

## Components

### ActionButtons.tsx
Context-sensitive buttons that appear when valid code is selected.

**Features:**
- Appears only when valid code is selected
- "Explain Code Section" button for AI explanations
- "Modify Code Section" button for AI modifications
- Loading states and disabled states
- Keyboard shortcuts (Ctrl+E for explain, Ctrl+M for modify)
- Proper accessibility with ARIA labels
- Selection info display (character count, line count)
- Customizable positioning

**Props:**
- `hasSelection`: Whether code is currently selected
- `isValidSelection`: Whether the selection meets validation criteria
- `selection`: The current editor selection object
- `activeTab`: Which editor tab is active ('design' | 'testbench')
- `onExplain`: Callback for explain action
- `onModify`: Callback for modify action
- `isLoading`: Whether AI operations are in progress
- `disabled`: Whether buttons should be disabled
- `position`: Custom positioning for the buttons

### ModificationModal.tsx
Modal dialog for entering code modification instructions.

**Features:**
- Full-screen modal with backdrop
- Selected code preview
- Text input with validation (min/max length)
- Character counter with visual feedback
- Auto-resizing textarea
- Keyboard shortcuts (Ctrl+Enter to submit, Esc to cancel)
- Loading states during AI operations
- Help text and tips for better results
- Click-outside-to-close functionality

**Props:**
- `isOpen`: Whether the modal is visible
- `onClose`: Callback to close the modal
- `onSubmit`: Callback when modification is submitted
- `selection`: The selected code to modify
- `activeTab`: Which editor tab the selection is from
- `isLoading`: Whether AI modification is in progress
- `maxLength`: Maximum instruction length (default: 1000)
- `minLength`: Minimum instruction length (default: 5)

### CodeEditorPanel.tsx (Updated)
The main editor panel now integrates the action buttons and modal.

**New Props:**
- `onExplainCode`: Handler for code explanation requests
- `onModifyCode`: Handler for code modification requests
- `isAILoading`: Whether AI operations are in progress

## Integration

### Basic Usage

```tsx
import CodeEditorPanel from './components/editor/CodeEditorPanel';

function MyEditor() {
  const handleExplainCode = (selection: EditorSelection, tab: EditorTab) => {
    // Send selection to AI for explanation
    console.log('Explaining code:', selection.selectedText);
  };

  const handleModifyCode = (instructions: string, selection: EditorSelection, tab: EditorTab) => {
    // Send selection and instructions to AI for modification
    console.log('Modifying code:', selection.selectedText, 'with:', instructions);
  };

  return (
    <CodeEditorPanel
      designCode={designCode}
      testbenchCode={testbenchCode}
      onCodeChange={handleCodeChange}
      onExplainCode={handleExplainCode}
      onModifyCode={handleModifyCode}
      isAILoading={isAILoading}
    />
  );
}
```

### With API Integration

```tsx
import { useAIOperations } from '../api/hooks/useAIOperations';

function EditorWithAI() {
  const { explainCode, modifyCode, isLoading } = useAIOperations();

  const handleExplainCode = async (selection: EditorSelection, tab: EditorTab) => {
    try {
      const explanation = await explainCode.mutateAsync({
        code: selection.selectedText,
        model: selectedModel
      });
      // Handle explanation result
    } catch (error) {
      // Handle error
    }
  };

  const handleModifyCode = async (instructions: string, selection: EditorSelection, tab: EditorTab) => {
    try {
      const modifiedCode = await modifyCode.mutateAsync({
        originalCode: selection.selectedText,
        modificationPrompt: instructions,
        model: selectedModel
      });
      // Update editor with modified code
    } catch (error) {
      // Handle error
    }
  };

  return (
    <CodeEditorPanel
      designCode={designCode}
      testbenchCode={testbenchCode}
      onCodeChange={handleCodeChange}
      onExplainCode={handleExplainCode}
      onModifyCode={handleModifyCode}
      isAILoading={isLoading}
    />
  );
}
```

## Selection Validation

The action buttons use the `useEditorSelection` hook for selection management and validation:

- **Minimum Length**: Selections must be at least 1 character (configurable)
- **Maximum Length**: Selections cannot exceed 10,000 characters (configurable)
- **Content Validation**: Selections must contain non-whitespace content
- **VHDL-Specific**: Future enhancements could add VHDL syntax validation

## Keyboard Shortcuts

- **Ctrl+E**: Explain selected code
- **Ctrl+M**: Modify selected code
- **Escape**: Close modification modal
- **Ctrl+Enter**: Submit modification (when modal is open)

## Accessibility

- Proper ARIA labels and roles
- Keyboard navigation support
- Screen reader friendly
- Focus management
- High contrast support

## Testing

### ActionButtons Tests
- Visibility based on selection state
- Button interactions and callbacks
- Keyboard shortcuts
- Loading and disabled states
- Selection info display
- Accessibility features

### ModificationModal Tests
- Modal visibility and state management
- Input validation and character limits
- Form submission and cancellation
- Keyboard shortcuts
- Loading states
- Help text and user guidance

### Integration Tests
- CodeEditorPanel integration
- Selection change handling
- AI operation flow
- Error handling

## Demo

See `ActionButtonsDemo.tsx` for a complete interactive demonstration of the action buttons functionality.

## Future Enhancements

1. **Smart Positioning**: Calculate optimal button position based on selection coordinates
2. **Context Awareness**: Provide different actions based on selected VHDL constructs
3. **Batch Operations**: Support for multiple selections
4. **History**: Track and replay previous modifications
5. **Templates**: Pre-defined modification templates
6. **Syntax Validation**: Real-time VHDL syntax checking
7. **Code Suggestions**: AI-powered code completion hints