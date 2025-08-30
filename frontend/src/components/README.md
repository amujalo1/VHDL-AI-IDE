# Components Directory

This directory contains all React components organized by functionality.

## Structure

- `layout/` - Layout components (MainLayout, etc.)
- `views/` - Page-level view components
- `ui/` - Reusable UI components (buttons, inputs, etc.) - to be added in future tasks
- `editor/` - Code editor related components - to be added in future tasks
- `panels/` - Panel components (PromptInput, Output, etc.) - to be added in future tasks

## Current Components

### Layout Components
- `MainLayout.tsx` - Main three-panel responsive layout for the IDE

### View Components  
- `IDEView.tsx` - Main IDE view container

## Testing

Each component should have corresponding test files in `__tests__` directories following the pattern `ComponentName.test.tsx`.

## Responsive Design

All components use Tailwind CSS with responsive breakpoints:
- Mobile/Tablet: Stacked layout
- Desktop (lg+): Three-panel side-by-side layout