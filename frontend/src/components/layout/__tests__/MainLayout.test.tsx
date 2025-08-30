import React from 'react'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import MainLayout from '../MainLayout'

// Mock child component for testing
const MockChild = () => <div data-testid="mock-child">Mock Child</div>

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  )
}

describe('MainLayout', () => {
  it('renders the main layout with header', () => {
    renderWithRouter(
      <MainLayout>
        <MockChild />
      </MainLayout>
    )

    // Check if header is rendered
    expect(screen.getByText('VHDL AI IDE')).toBeInTheDocument()
    expect(screen.getByText('AI-Powered VHDL Development')).toBeInTheDocument()
  })

  it('renders the three-panel structure', () => {
    renderWithRouter(
      <MainLayout>
        <MockChild />
      </MainLayout>
    )

    // Check if all three panels are present
    expect(screen.getByText('Prompt Input')).toBeInTheDocument()
    expect(screen.getByText('Code Editor')).toBeInTheDocument()
    expect(screen.getByText('Output')).toBeInTheDocument()
  })

  it('renders children content', () => {
    renderWithRouter(
      <MainLayout>
        <MockChild />
      </MainLayout>
    )

    // Check if children are rendered (though they're not visible in this layout)
    expect(screen.getByTestId('mock-child')).toBeInTheDocument()
  })

  it('has responsive layout classes', () => {
    const { container } = renderWithRouter(
      <MainLayout>
        <MockChild />
      </MainLayout>
    )

    // Check for responsive classes in the main layout
    const mainContainer = container.querySelector('.flex.flex-col.lg\\:flex-row')
    expect(mainContainer).toBeInTheDocument()
  })
})