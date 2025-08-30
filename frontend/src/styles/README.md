# Styles and Responsive Design

## Responsive Breakpoints

The application uses Tailwind CSS responsive breakpoints:

- **Mobile (default)**: < 768px - Stacked layout, full-width panels
- **Tablet (md)**: 768px - 1024px - Stacked layout with improved spacing
- **Desktop (lg+)**: > 1024px - Three-panel side-by-side layout

## Layout Structure

### Mobile/Tablet Layout
```
┌─────────────────────┐
│      Header         │
├─────────────────────┤
│   Prompt Input      │
├─────────────────────┤
│   Code Editor       │
├─────────────────────┤
│     Output          │
└─────────────────────┘
```

### Desktop Layout
```
┌─────────────────────────────────────┐
│              Header                 │
├─────────────┬─────────────┬─────────┤
│   Prompt    │    Code     │ Output  │
│   Input     │   Editor    │         │
│   (1/3)     │    (2/3)    │  (1/3)  │
│             │             │         │
└─────────────┴─────────────┴─────────┘
```

## CSS Classes

### Panel Classes
- `.panel` - Base panel styling with border and shadow
- `.panel-header` - Panel header with consistent padding and typography
- `.panel-content` - Panel content area with proper padding

### Button Classes
- `.btn-primary` - Primary action buttons
- `.btn-secondary` - Secondary action buttons

## Responsive Utilities

The layout uses Tailwind's responsive prefixes:
- `flex-col lg:flex-row` - Stack vertically on mobile, horizontally on desktop
- `w-full lg:w-1/3` - Full width on mobile, 1/3 width on desktop
- `border-r border-gray-200` - Right border for panel separation