import React from 'react'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '../App'

// Create a test query client
const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
})

const renderWithProviders = (component: React.ReactElement) => {
  const testQueryClient = createTestQueryClient()
  return render(
    <QueryClientProvider client={testQueryClient}>
      {component}
    </QueryClientProvider>
  )
}

describe('App', () => {
  it('renders without crashing', () => {
    renderWithProviders(<App />)
    
    // Check if the main layout is rendered
    expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument()
  })

  it('renders the IDE view', () => {
    renderWithProviders(<App />)
    
    // Check if IDE view content is present
    expect(screen.getByText('Ready for AI-powered VHDL development')).toBeInTheDocument()
  })

  it('has proper routing structure', () => {
    renderWithProviders(<App />)
    
    // Check if all main panels are present (from MainLayout)
    expect(screen.getByText('Prompt Input')).toBeInTheDocument()
    expect(screen.getByText('Code Editor')).toBeInTheDocument()
    expect(screen.getByText('Output')).toBeInTheDocument()
  })
})