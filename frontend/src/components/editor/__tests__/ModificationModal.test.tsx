/**
 * Tests for ModificationModal component
 * Tests modal functionality, validation, and user interactions
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ModificationModal from '../ModificationModal';
import { EditorSelection } from '../../../types/editor';

// Mock selection data
const mockSelection: EditorSelection = {
  startLine: 1,
  startColumn: 1,
  endLine: 3,
  endColumn: 10,
  selectedText: 'signal clk : std_logic;\nsignal rst : std_logic;'
};

const mockHandlers = {
  onClose: jest.fn(),
  onSubmit: jest.fn()
};

describe('ModificationModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Visibility', () => {
    it('should not render when isOpen is false', () => {
      const { container } = render(
        <ModificationModal
          isOpen={false}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should render when isOpen is true', () => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );

      expect(screen.getByText('Modify Code Section')).toBeInTheDocument();
      expect(screen.getByText('Describe how you want to modify the selected code')).toBeInTheDocument();
    });
  });

  describe('Selected Code Display', () => {
    beforeEach(() => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );
    });

    it('should display selected code preview', () => {
      expect(screen.getByText('Selected Code (design.vhd):')).toBeInTheDocument();
      expect(screen.getByText(mockSelection.selectedText)).toBeInTheDocument();
    });

    it('should display selection metadata', () => {
      expect(screen.getByText(/Lines 1-3 • \d+ characters/)).toBeInTheDocument();
    });
  });

  describe('Input Validation', () => {
    beforeEach(() => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
          minLength={5}
          maxLength={100}
        />
      );
    });

    it('should show error for input too short', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);

      await user.type(textarea, 'Hi');

      await waitFor(() => {
        expect(screen.getByText('Instructions must be at least 5 characters long')).toBeInTheDocument();
      });

      const submitButton = screen.getByText('Modify Code');
      expect(submitButton).toBeDisabled();
    });

    it('should show error for input too long', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);
      const longText = 'a'.repeat(101);

      await user.type(textarea, longText);

      await waitFor(() => {
        expect(screen.getByText('Instructions must be no more than 100 characters long')).toBeInTheDocument();
      });

      const submitButton = screen.getByText('Modify Code');
      expect(submitButton).toBeDisabled();
    });

    it('should enable submit button for valid input', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);

      await user.type(textarea, 'Add error handling to this code');

      await waitFor(() => {
        const submitButton = screen.getByText('Modify Code');
        expect(submitButton).not.toBeDisabled();
      });
    });

    it('should show character count', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);

      await user.type(textarea, 'Test input');

      await waitFor(() => {
        expect(screen.getByText('10/100 characters')).toBeInTheDocument();
      });
    });
  });

  describe('Form Submission', () => {
    beforeEach(() => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );
    });

    it('should call onSubmit with correct parameters when form is submitted', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);
      const submitButton = screen.getByText('Modify Code');

      await user.type(textarea, 'Add error handling to this code');
      await user.click(submitButton);

      expect(mockHandlers.onSubmit).toHaveBeenCalledWith(
        'Add error handling to this code',
        mockSelection,
        'design'
      );
    });

    it('should not submit when input is invalid', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);
      const submitButton = screen.getByText('Modify Code');

      await user.type(textarea, 'Hi'); // Too short
      await user.click(submitButton);

      expect(mockHandlers.onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Modal Closing', () => {
    beforeEach(() => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );
    });

    it('should call onClose when cancel button is clicked', async () => {
      const user = userEvent.setup();
      const cancelButton = screen.getByText('Cancel');

      await user.click(cancelButton);

      expect(mockHandlers.onClose).toHaveBeenCalled();
    });

    it('should call onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      const closeButton = screen.getByLabelText('Close modal');

      await user.click(closeButton);

      expect(mockHandlers.onClose).toHaveBeenCalled();
    });
  });

  describe('Keyboard Shortcuts', () => {
    beforeEach(() => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );
    });

    it('should close modal on Escape key', async () => {
      const user = userEvent.setup();

      await user.keyboard('{Escape}');

      expect(mockHandlers.onClose).toHaveBeenCalled();
    });

    it('should submit form on Ctrl+Enter with valid input', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);

      await user.type(textarea, 'Add error handling to this code');
      await user.keyboard('{Control>}{Enter}{/Control}');

      expect(mockHandlers.onSubmit).toHaveBeenCalledWith(
        'Add error handling to this code',
        mockSelection,
        'design'
      );
    });

    it('should not submit on Ctrl+Enter with invalid input', async () => {
      const user = userEvent.setup();
      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);

      await user.type(textarea, 'Hi'); // Too short
      await user.keyboard('{Control>}{Enter}{/Control}');

      expect(mockHandlers.onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Loading State', () => {
    it('should disable form elements when loading', () => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
          isLoading={true}
        />
      );

      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);
      const submitButton = screen.getByText('Modifying...');
      const cancelButton = screen.getByText('Cancel');
      const closeButton = screen.getByLabelText('Close modal');

      expect(textarea).toBeDisabled();
      expect(submitButton).toBeDisabled();
      expect(cancelButton).toBeDisabled();
      expect(closeButton).toBeDisabled();
    });

    it('should show loading spinner in submit button', () => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
          isLoading={true}
        />
      );

      expect(screen.getByText('Modifying...')).toBeInTheDocument();
    });
  });

  describe('Help Text', () => {
    it('should display helpful tips', () => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );

      expect(screen.getByText('Tips for better results:')).toBeInTheDocument();
      expect(screen.getByText(/Be specific about what changes you want/)).toBeInTheDocument();
      expect(screen.getByText(/Mention VHDL-specific requirements/)).toBeInTheDocument();
    });

    it('should display keyboard shortcut hints', () => {
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );

      expect(screen.getByText(/Ctrl\+Enter/)).toBeInTheDocument();
      expect(screen.getByText(/Esc/)).toBeInTheDocument();
    });
  });

  describe('Auto-resize Textarea', () => {
    it('should handle textarea input events', async () => {
      const user = userEvent.setup();
      
      render(
        <ModificationModal
          isOpen={true}
          onClose={mockHandlers.onClose}
          onSubmit={mockHandlers.onSubmit}
          selection={mockSelection}
          activeTab="design"
        />
      );

      const textarea = screen.getByPlaceholderText(/Describe how you want to modify/);
      
      await user.type(textarea, 'This is a test input that should trigger the auto-resize functionality');

      // The textarea should have received the input
      expect(textarea).toHaveValue('This is a test input that should trigger the auto-resize functionality');
    });
  });
});