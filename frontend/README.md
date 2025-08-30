# VHDL AI IDE Frontend

React TypeScript frontend for the VHDL AI IDE application.

## Features Implemented

### ✅ Task 5: Frontend Foundation and Routing
- React 18 application with TypeScript and Vite
- React Router DOM for single-page application navigation
- Tailwind CSS responsive design system
- Main layout component with three-panel structure
- Responsive design breakpoints for desktop and tablet

## Project Structure

```
src/
├── components/           # React components
│   ├── layout/          # Layout components (MainLayout)
│   ├── views/           # Page-level views (IDEView)
│   └── index.ts         # Component exports
├── config/              # Configuration files
│   └── env.ts           # Environment configuration
├── styles/              # Style documentation
├── types/               # TypeScript type definitions
├── __tests__/           # Application-level tests
└── main.tsx             # Application entry point
```

## Technology Stack

- **React 18** - Modern React with hooks and concurrent features
- **TypeScript** - Type safety and better development experience
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router DOM** - Client-side routing
- **React Query** - Server state management
- **Zustand** - Client state management
- **Jest + React Testing Library** - Testing framework

## Responsive Design

The application uses a three-panel layout that adapts to different screen sizes:

- **Mobile/Tablet**: Stacked vertical layout
- **Desktop**: Side-by-side three-panel layout (1/3 - 2/3 - 1/3)

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Run linting
npm run lint
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_APP_NAME=VHDL AI IDE
VITE_APP_VERSION=1.0.0
```

## Next Steps

The following components will be implemented in future tasks:
- Prompt Input Panel (Task 8)
- Monaco Editor Integration (Task 7)
- Output Panel (Task 9)
- State Management (Task 6)
- API Integration (Task 11)