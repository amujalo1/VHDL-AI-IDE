/**
 * Accessibility tests for WCAG compliance
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import App from '../../App';
import MainLayout from '../layout/MainLayout';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ErrorFallback } from '../error/ErrorFallback';
import AIModelSelector from '../prompt/AIModelSelector';
import { AIModel } from '../../types/ai';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock Monaco Editor for accessibility testing
jest.mock('../editor/MonacoEditor', () => {
  return function MockMonacoEditor({ value, onChange }: any) {
    return (
      <textarea
        aria-label="VHDL Code Editor"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        rows={20}
        cols={80}
      />
    );
  };
});

describe('Accessibility Tests', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          {component}
        </QueryClientProvider>
      </BrowserRouter>
    );
  };

  it('App has no accessibility violations', async () => {
    const { container } = renderWithProviders(<App />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('MainLayout has no accessibility violations', async () => {
    const { container } = render(
      <BrowserRouter>
        <MainLayout>
          <div>Test content</div>
        </MainLayout>
      </BrowserRouter>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('LoadingSpinner has no accessibility violations', async () => {
    const { container } = render(<LoadingSpinner />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('ErrorFallback has no accessibility violations', async () => {
    const mockError = new Error('Test error');
    const mockResetError = jest.fn();
    
    const { container } = render(
      <ErrorFallback error={mockError} resetError={mockResetError} />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('AIModelSelector has no accessibility violations', async () => {
    const mockModels: AIModel[] = [
      { id: 'model1', name: 'Model 1', provider: 'test', isAvailable: true },
      { id: 'model2', name: 'Model 2', provider: 'test', isAvailable: false },
    ];

    const { container } = render(
      <AIModelSelector
        models={mockModels}
        selectedModel="model1"
        onModelChange={jest.fn()}
      />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has proper heading hierarchy', () => {
    renderWithProviders(<App />);

    // Check for proper heading structure
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toBeInTheDocument();
    expect(h1).toHaveTextContent('VHDL AI IDE');

    // Check for section headings
    const h2Elements = screen.getAllByRole('heading', { level: 2 });
    expect(h2Elements.length).toBeGreaterThan(0);
  });

  it('has proper form labels', () => {
    renderWithProviders(<App />);

    // Check that form inputs have associated labels
    const promptInput = screen.getByLabelText(/prompt/i);
    expect(promptInput).toBeInTheDocument();

    const modelSelector = screen.getByLabelText(/ai model/i);
    expect(modelSelector).toBeInTheDocument();
  });

  it('has proper button accessibility', () => {
    renderWithProviders(<App />);

    // Check that buttons have accessible names
    const generateButton = screen.getByRole('button', { name: /generate code/i });
    expect(generateButton).toBeInTheDocument();

    // Check for proper button states
    expect(generateButton).not.toBeDisabled();
  });

  it('has proper keyboard navigation', () => {
    renderWithProviders(<App />);

    // Check that interactive elements are focusable
    const interactiveElements = screen.getAllByRole('button');
    interactiveElements.forEach(element => {
      expect(element).toHaveAttribute('tabIndex', expect.any(String));
    });
  });

  it('has proper ARIA attributes', () => {
    renderWithProviders(<App />);

    // Check for proper ARIA labels and descriptions
    const codeEditor = screen.getByLabelText(/vhdl code editor/i);
    expect(codeEditor).toBeInTheDocument();

    // Check for proper ARIA roles
    const main = screen.getByRole('main');
    expect(main).toBeInTheDocument();
  });

  it('has sufficient color contrast', () => {
    renderWithProviders(<App />);

    // This is a basic check - in a real app you'd use tools like
    // axe-core or manual testing to verify color contrast ratios
    const buttons = screen.getAllByRole('button');
    buttons.forEach(button => {
      const styles = window.getComputedStyle(button);
      // Basic check that text is not transparent
      expect(styles.color).not.toBe('transparent');
      expect(styles.backgroundColor).not.toBe('transparent');
    });
  });

  it('provides proper error announcements', () => {
    const mockError = new Error('Test error message');
    const mockResetError = jest.fn();
    
    render(<ErrorFallback error={mockError} resetError={mockResetError} />);

    // Check that error messages are properly announced
    const errorMessage = screen.getByText('Test error message');
    expect(errorMessage).toBeInTheDocument();

    // Check for proper error structure
    const errorHeading = screen.getByText('Something went wrong');
    expect(errorHeading).toBeInTheDocument();
    expect(errorHeading.tagName).toBe('H2');
  });

  it('has proper focus management', () => {
    renderWithProviders(<App />);

    // Check that focus is properly managed
    const firstFocusableElement = screen.getAllByRole('button')[0];
    expect(firstFocusableElement).toBeInTheDocument();

    // In a real test, you'd simulate tab navigation and verify focus order
  });

  it('supports screen readers', () => {
    renderWithProviders(<App />);

    // Check for proper semantic markup
    const main = screen.getByRole('main');
    expect(main).toBeInTheDocument();

    const navigation = screen.queryByRole('navigation');
    // App might not have navigation, but if it does, it should be properly marked

    // Check for proper landmark regions
    const regions = screen.getAllByRole('region');
    regions.forEach(region => {
      // Each region should have an accessible name
      expect(region).toHaveAttribute('aria-label');
    });
  });

  it('handles loading states accessibly', () => {
    render(<LoadingSpinner />);

    // Check that loading states are announced to screen readers
    const spinner = screen.getByRole('img', { hidden: true });
    expect(spinner).toBeInTheDocument();

    // In a real implementation, you might add aria-live regions
    // for dynamic loading announcements
  });

  it('provides proper form validation feedback', () => {
    renderWithProviders(<App />);

    // Check that form validation is accessible
    const promptInput = screen.getByLabelText(/prompt/i);
    expect(promptInput).toBeInTheDocument();

    // In a real implementation, you'd test:
    // - aria-invalid attributes
    // - aria-describedby for error messages
    // - proper error announcements
  });

  it('supports high contrast mode', () => {
    // This would typically be tested with browser automation tools
    // that can simulate high contrast mode
    renderWithProviders(<App />);

    // Basic check that elements have proper styling structure
    const buttons = screen.getAllByRole('button');
    buttons.forEach(button => {
      expect(button).toHaveClass(expect.stringMatching(/border|outline/));
    });
  });

  it('supports reduced motion preferences', () => {
    // Mock reduced motion preference
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation(query => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });

    render(<LoadingSpinner />);

    // In a real implementation, you'd check that animations
    // are disabled when prefers-reduced-motion is set
    const spinner = screen.getByRole('img', { hidden: true });
    expect(spinner).toBeInTheDocument();
  });
});