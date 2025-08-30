/**
 * Tests for ActionButtons component
 * Tests context-sensitive button system with selection detection
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ActionButtons from '../ActionButtons';
import { EditorSelection } from '../../../types/editor';

// Mock selection data
const mockSelection: EditorSelection = {
  startLine: 1,
  startColumn: 1,
  endLine: 3,
  endColumn: 10,
  selectedText: 'signal clk : std_logic;'
};

const mockHandlers = {
  onExplain: jest.fn(),
  onModify: jest.fn()
};

describe('ActionButtons', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Visibility', () => {
    it('should not render when hasSelection is false', () => {
      const { container } = render(
        <ActionButtons
          hasSelection={false}
          isValidSelection={false}
          selection={null}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should not render when selection is invalid', () => {
      const { container } = render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={false}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should render when hasSelection is true and selection is valid', () => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );

      expect(screen.getByRole('toolbar')).toBeInTheDocument();
      expect(screen.getByText('Explain Code')).toBeInTheDocument();
      expect(screen.getByText('Modify Code')).toBeInTheDocument();
    });
  });

  describe('Button Interactions', () => {
    beforeEach(() => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );
    });

    it('should call onExplain when explain button is clicked', async () => {
      const user = userEvent.setup();
      const explainButton = screen.getByText('Explain Code');

      await user.click(explainButton);

      expect(mockHandlers.onExplain).toHaveBeenCalledWith(mockSelection, 'design');
    });

    it('should call onModify when modify button is clicked', async () => {
      const user = userEvent.setup();
      const modifyButton = screen.getByText('Modify Code');

      await user.click(modifyButton);

      expect(mockHandlers.onModify).toHaveBeenCalledWith(mockSelection, 'design');
    });

    it('should handle keyboard shortcuts', async () => {
      const user = userEvent.setup();

      // Ctrl+E for explain
      await user.keyboard('{Control>}e{/Control}');
      expect(mockHandlers.onExplain).toHaveBeenCalledWith(mockSelection, 'design');

      // Ctrl+M for modify
      await user.keyboard('{Control>}m{/Control}');
      expect(mockHandlers.onModify).toHaveBeenCalledWith(mockSelection, 'design');
    });
  });

  describe('Loading State', () => {
    it('should disable buttons when loading', () => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
          isLoading={true}
        />
      );

      const explainButton = screen.getByText('Explain Code').closest('button');
      const modifyButton = screen.getByText('Modify Code').closest('button');

      expect(explainButton).toBeDisabled();
      expect(modifyButton).toBeDisabled();
    });

    it('should show loading spinner when loading', () => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
          isLoading={true}
        />
      );

      const spinners = screen.getAllByRole('img', { hidden: true });
      expect(spinners).toHaveLength(2); // One for each button
    });
  });

  describe('Disabled State', () => {
    it('should disable buttons when disabled prop is true', () => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
          disabled={true}
        />
      );

      const explainButton = screen.getByText('Explain Code').closest('button');
      const modifyButton = screen.getByText('Modify Code').closest('button');

      expect(explainButton).toBeDisabled();
      expect(modifyButton).toBeDisabled();
    });
  });

  describe('Selection Info Display', () => {
    it('should display selection character count', () => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );

      expect(screen.getByText('22 chars')).toBeInTheDocument();
    });

    it('should display line count for multi-line selections', () => {
      const multiLineSelection: EditorSelection = {
        startLine: 1,
        startColumn: 1,
        endLine: 5,
        endColumn: 10,
        selectedText: 'signal clk : std_logic;\nsignal rst : std_logic;'
      };

      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={multiLineSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );

      expect(screen.getByText(/47 chars • 5 lines/)).toBeInTheDocument();
    });
  });

  describe('Positioning', () => {
    it('should use provided position', () => {
      const position = { top: 100, left: 200 };
      
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
          position={position}
        />
      );

      const toolbar = screen.getByRole('toolbar');
      expect(toolbar).toHaveStyle({
        top: '100px',
        left: '200px'
      });
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      render(
        <ActionButtons
          hasSelection={true}
          isValidSelection={true}
          selection={mockSelection}
          activeTab="design"
          onExplain={mockHandlers.onExplain}
          onModify={mockHandlers.onModify}
        />
      );
    });

    it('should have proper ARIA labels', () => {
      expect(screen.getByRole('toolbar')).toHaveAttribute('aria-label', 'Code selection actions');
      expect(screen.getByLabelText('Explain selected code section')).toBeInTheDocument();
      expect(screen.getByLabelText('Modify selected code section')).toBeInTheDocument();
    });

    it('should have proper button titles for tooltips', () => {
      const explainButton = screen.getByText('Explain Code').closest('button');
      const modifyButton = screen.getByText('Modify Code').closest('button');

      expect(explainButton).toHaveAttribute('title', 'Explain selected code section (Ctrl+E)');
      expect(modifyButton).toHaveAttribute('title', 'Modify selected code section (Ctrl+M)');
    });
  });
});