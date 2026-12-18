import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWrapper } from '@src/setupTest';
import EmailDomainsInput from './EmailDomainsInput';

const renderEmailDomainsInput = (props = {}) => renderWrapper(
  <EmailDomainsInput
    value={['empresa.com', 'outra.pt']}
    onChange={jest.fn()}
    isEditable={jest.fn().mockReturnValue(true)}
    {...props}
  />,
);

describe('EmailDomainsInput', () => {
  it('shows the stored domains as a comma-separated list', () => {
    renderEmailDomainsInput();

    expect(screen.getByDisplayValue('empresa.com, outra.pt')).toBeInTheDocument();
  });

  it('displays label and the help text that explains what the domains limit', () => {
    renderEmailDomainsInput();

    expect(screen.getByLabelText('Allowed email domains')).toBeInTheDocument();
    expect(screen.getByText(/only users with an activated account and an email address from one of these domains/)).toBeInTheDocument();
    expect(screen.getByText(/Invited users can always join\. Leave empty to let anyone self-enroll\./)).toBeInTheDocument();
  });

  it('calls onChange with parsed array, then onBlur, on blur', async () => {
    const user = userEvent.setup();
    const mockOnChange = jest.fn();
    const mockOnBlur = jest.fn();
    renderEmailDomainsInput({ onChange: mockOnChange, onBlur: mockOnBlur });

    const input = screen.getByDisplayValue('empresa.com, outra.pt');
    await user.clear(input);
    await user.type(input, '@newdomain.com, another.org');
    await user.tab();

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(['@newdomain.com', 'another.org']);
    });
    expect(mockOnBlur).toHaveBeenCalled();
  });

  it('handles empty values correctly', async () => {
    const user = userEvent.setup();
    const mockOnChange = jest.fn();
    renderEmailDomainsInput({ onChange: mockOnChange, value: [] });

    const input = screen.getByDisplayValue('');
    await user.type(input, 'test.com');
    await user.tab();

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(['test.com']);
    });
  });

  it('filters out empty strings when parsing, adding to previous values', async () => {
    const user = userEvent.setup();
    const mockOnChange = jest.fn();
    renderEmailDomainsInput({ onChange: mockOnChange });

    const input = screen.getByDisplayValue('empresa.com, outra.pt');
    await user.type(input, ',test.com, , another.com, ');
    await user.tab();

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith(['empresa.com', 'outra.pt', 'test.com', 'another.com']);
    });
  });

  it('clears the list when the field is emptied', async () => {
    const user = userEvent.setup();
    const mockOnChange = jest.fn();
    renderEmailDomainsInput({ onChange: mockOnChange });

    await user.clear(screen.getByDisplayValue('empresa.com, outra.pt'));
    await user.tab();

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith([]);
    });
  });

  it('shows the error message', () => {
    renderEmailDomainsInput({ errorMessage: 'Enter email domains such as empresa.com, separated by commas.' });

    expect(screen.getByText('Enter email domains such as empresa.com, separated by commas.')).toBeInTheDocument();
  });

  it('respects disabled state', () => {
    const mockIsEditable = jest.fn().mockReturnValue(false);
    renderEmailDomainsInput({ isEditable: mockIsEditable });

    const input = screen.getByDisplayValue('empresa.com, outra.pt');
    expect(input).toBeDisabled();
    expect(mockIsEditable).toHaveBeenCalledWith('allowedEmailDomains');
  });
});
