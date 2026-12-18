import { useRef } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWrapper } from '@src/setupTest';
import * as appHooks from '@src/hooks';
import * as catalogHooks from '@src/catalogs/data/hooks';
import * as settingsHooks from '../data/hooks';
import CatalogSettingsForm from './CatalogSettingsForm';

jest.mock('@src/hooks', () => ({
  useCurrentUser: jest.fn(),
}));

jest.mock('@src/catalogs/data/hooks', () => ({
  useCatalogDetails: jest.fn(),
}));

jest.mock('../data/hooks', () => ({
  useUpdateCatalog: jest.fn(),
}));

jest.mock('@src/notification', () => ({
  useNotification: jest.fn(() => ({
    showNotification: jest.fn(),
  })),
}));

const mockUseCurrentUser = appHooks.useCurrentUser as jest.Mock;
const mockUseCatalogDetails = catalogHooks.useCatalogDetails as jest.Mock;
const mockUseUpdateCatalog = settingsHooks.useUpdateCatalog as jest.Mock;

const TestWrapper = ({ catalogSlug, onSuccess }: { catalogSlug: string; onSuccess?: () => void }) => {
  const formRef = useRef<{ submitForm:() => void }>(null);

  return (
    <div>
      <CatalogSettingsForm ref={formRef} catalogSlug={catalogSlug} onSuccess={onSuccess} />
      <button type="button" onClick={() => formRef.current?.submitForm()}>Submit Form</button>
    </div>
  );
};

describe('CatalogSettingsForm', () => {
  const mockCatalog = {
    id: '1',
    name: 'Test Catalog',
    slug: 'test-catalog',
    alternativeLink: 'https://example.com',
    authorizationMessage: 'Auth message',
    supportEmail: 'support@example.com',
    allowedEmailDomains: ['edx.org'],
    availableStartDate: '2023-01-01T00:00:00Z',
    availableEndDate: '2023-12-31T23:59:59Z',
    isSelfEnrollment: true,
    visibility: 'link_only',
    courseEnrollmentsLimit: 100,
    userLimit: 50,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseCurrentUser.mockReturnValue({ isAdmin: true });
    mockUseCatalogDetails.mockReturnValue({ data: mockCatalog });
    mockUseUpdateCatalog.mockReturnValue({ mutate: jest.fn() });
  });

  it('renders form fields with catalog data', async () => {
    renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Catalog')).toBeInTheDocument();
      expect(screen.getByDisplayValue('https://example.com')).toBeInTheDocument();
      expect(screen.getByDisplayValue('support@example.com')).toBeInTheDocument();
    });
  });

  it('displays all form sections', async () => {
    renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

    await waitFor(() => {
      expect(screen.getByText(/general information/i)).toBeInTheDocument();
      expect(screen.getByText(/enrollment settings/i)).toBeInTheDocument();
      expect(screen.getByText(/^authorization$/i)).toBeInTheDocument();
      expect(screen.getByText(/advanced settings/i)).toBeInTheDocument();
    });
  });

  it('allows admin to edit all fields', async () => {
    mockUseCurrentUser.mockReturnValue({
      isAdmin: true,
    });

    renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

    await waitFor(() => {
      const nameInput = screen.getByDisplayValue('Test Catalog');
      expect(nameInput).not.toBeDisabled();
    });
  });

  it('restricts non-admin to limited fields only', async () => {
    mockUseCurrentUser.mockReturnValue({
      isAdmin: false,
    });

    renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

    await waitFor(() => {
      const nameInput = screen.getByDisplayValue('Test Catalog');
      expect(nameInput).toBeDisabled();

      // Limited fields should be editable
      const alternativeLinkInput = screen.getByDisplayValue('https://example.com');
      expect(alternativeLinkInput).not.toBeDisabled();
    });
  });

  it('submits form with updated data', async () => {
    const user = userEvent.setup();
    const mockMutate = jest.fn();
    mockUseUpdateCatalog.mockReturnValue({
      mutate: mockMutate,
    });

    renderWrapper(<TestWrapper catalogSlug="test-catalog" />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Catalog')).toBeInTheDocument();
    });

    const nameInput = screen.getByDisplayValue('Test Catalog');
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Catalog Name');

    const submitButton = screen.getByText('Submit Form');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
    });
  });

  it('calls onSuccess callback after successful update', async () => {
    const user = userEvent.setup();
    const onSuccessMock = jest.fn();
    const mockMutate = jest.fn((_, options) => {
      options.onSuccess();
    });

    mockUseUpdateCatalog.mockReturnValue({
      mutate: mockMutate,
    });

    renderWrapper(<TestWrapper catalogSlug="test-catalog" onSuccess={onSuccessMock} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Catalog')).toBeInTheDocument();
    });

    const submitButton = screen.getByText('Submit Form');
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSuccessMock).toHaveBeenCalled();
    });
  });

  it('shows validation errors for invalid input', async () => {
    const user = userEvent.setup();

    renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Test Catalog')).toBeInTheDocument();
    });

    const nameInput = screen.getByDisplayValue('Test Catalog');
    await user.clear(nameInput);
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText(/catalog name must be at least 3 characters/i)).toBeInTheDocument();
    });
  });

  describe('allowed email domains', () => {
    const DOMAINS_ERROR = 'Enter email domains such as empresa.com, separated by commas.';
    const getDomainsInput = () => screen.getByLabelText('Allowed email domains') as HTMLInputElement;

    const submitAndGetData = async (user, mockMutate: jest.Mock) => {
      await user.click(screen.getByText('Submit Form'));
      await waitFor(() => expect(mockMutate).toHaveBeenCalledTimes(1));
      return mockMutate.mock.calls[0][0].data;
    };

    it('shows the stored domains', async () => {
      renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

      await waitFor(() => {
        expect(getDomainsInput().value).toBe('edx.org');
      });
    });

    it.each([true, false])('sends the typed domains (isAdmin=%s)', async (isAdmin) => {
      const user = userEvent.setup();
      const mockMutate = jest.fn();
      mockUseCurrentUser.mockReturnValue({ isAdmin });
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);
      const input = getDomainsInput();
      expect(input).not.toBeDisabled();
      await user.clear(input);
      await user.type(input, '@Empresa.com, outra.pt');
      await user.tab();

      const data = await submitAndGetData(user, mockMutate);
      expect(data.allowedEmailDomains).toEqual(['@Empresa.com', 'outra.pt']);
      expect(data).not.toHaveProperty('emailRegexes');
    });

    it('sends an empty list when the field is cleared, so anyone can self-enroll again', async () => {
      const user = userEvent.setup();
      const mockMutate = jest.fn();
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);
      await user.clear(getDomainsInput());
      await user.tab();

      const data = await submitAndGetData(user, mockMutate);
      expect(data.allowedEmailDomains).toEqual([]);
    });

    it.each([
      '.*@empresa\\.com',
      'ana@empresa.com',
      'empresa',
      'empresa.com outra.pt',
    ])('refuses %s with an error and does not submit', async (value) => {
      const user = userEvent.setup();
      const mockMutate = jest.fn();
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);
      await user.clear(getDomainsInput());
      await user.type(getDomainsInput(), value);
      await user.tab();

      expect(await screen.findByText(DOMAINS_ERROR)).toBeInTheDocument();
      await user.click(screen.getByText('Submit Form'));
      expect(mockMutate).not.toHaveBeenCalled();
    });
  });

  it('handles date fields correctly', async () => {
    renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

    await waitFor(() => {
      const startDateInput = screen.getByLabelText(/start date/i);
      const endDateInput = screen.getByLabelText(/end date/i);

      expect(startDateInput).toBeInTheDocument();
      expect(endDateInput).toBeInTheDocument();
    });
  });
  describe('visibility', () => {
    const SELF_ENROLLMENT_HINT = 'Self Enrollment is not available for Invitation only catalogs.';
    const getVisibilitySelect = () => screen.getByLabelText('Visibility') as HTMLSelectElement;
    const getSelfEnrollmentSwitch = () => screen.getByRole('switch') as HTMLInputElement;

    const submitAndGetData = async (user, mockMutate: jest.Mock) => {
      await user.click(screen.getByText('Submit Form'));
      await waitFor(() => expect(mockMutate).toHaveBeenCalledTimes(1));
      return mockMutate.mock.calls[0][0].data;
    };

    it('shows the stored visibility and offers the three API values to staff', async () => {
      renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

      const select = getVisibilitySelect();
      expect(select).not.toBeDisabled();
      expect(select.value).toBe('link_only');
      expect(Array.from(select.options).map((option) => [option.value, option.textContent])).toEqual([
        ['public', 'Public'],
        ['link_only', 'Link only'],
        ['invitation_only', 'Invitation only'],
      ]);
      expect(getSelfEnrollmentSwitch()).not.toBeDisabled();
      expect(screen.queryByText(SELF_ENROLLMENT_HINT)).not.toBeInTheDocument();
    });

    it('explains the selected visibility under the select', async () => {
      const user = userEvent.setup();
      renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

      const helps = {
        public: 'Listed on Learning Paths for every logged-in user.',
        link_only: 'Not listed on Learning Paths. Every logged-in user with the catalog link can open it.',
        invitation_only: 'Only its learners and invited users can see and open it.',
      };
      const expectOnlyHelp = (value: string) => Object.entries(helps).forEach(([key, text]) => {
        if (key === value) {
          expect(screen.getByText(text)).toBeInTheDocument();
        } else {
          expect(screen.queryByText(text)).not.toBeInTheDocument();
        }
      });

      expectOnlyHelp('link_only');
      await user.selectOptions(getVisibilitySelect(), 'public');
      expectOnlyHelp('public');
      await user.selectOptions(getVisibilitySelect(), 'invitation_only');
      expectOnlyHelp('invitation_only');
    });

    it('lets staff change the visibility and sends the new value', async () => {
      const user = userEvent.setup();
      const mockMutate = jest.fn();
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);
      await user.selectOptions(getVisibilitySelect(), 'public');

      const data = await submitAndGetData(user, mockMutate);
      expect(mockMutate.mock.calls[0][0].catalogId).toBe('1');
      expect(data.visibility).toBe('public');
      expect(data.isSelfEnrollment).toBe(true);
    });

    it('does not let a catalog manager change the visibility', async () => {
      const user = userEvent.setup();
      const mockMutate = jest.fn();
      mockUseCurrentUser.mockReturnValue({ isAdmin: false });
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);

      const select = getVisibilitySelect();
      expect(select).toBeDisabled();
      expect(select.value).toBe('link_only');
      expect(getSelfEnrollmentSwitch()).toBeDisabled();

      await user.selectOptions(select, 'public');
      expect(select.value).toBe('link_only');

      // The stored value goes back unchanged; the API ignores it for managers anyway.
      const data = await submitAndGetData(user, mockMutate);
      expect(data.visibility).toBe('link_only');
    });

    it('turns Self Enrollment off and disables it when staff choose Invitation only', async () => {
      const user = userEvent.setup();
      const mockMutate = jest.fn();
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);
      expect(getSelfEnrollmentSwitch()).toBeChecked();

      await user.selectOptions(getVisibilitySelect(), 'invitation_only');

      expect(getSelfEnrollmentSwitch()).not.toBeChecked();
      expect(getSelfEnrollmentSwitch()).toBeDisabled();
      expect(screen.getByText(SELF_ENROLLMENT_HINT)).toBeInTheDocument();

      const data = await submitAndGetData(user, mockMutate);
      expect(data.visibility).toBe('invitation_only');
      expect(data.isSelfEnrollment).toBe(false);
    });

    it('enables Self Enrollment again, still off, when staff leave Invitation only', async () => {
      const user = userEvent.setup();
      renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

      await user.selectOptions(getVisibilitySelect(), 'invitation_only');
      await user.selectOptions(getVisibilitySelect(), 'public');

      expect(getSelfEnrollmentSwitch()).not.toBeDisabled();
      expect(getSelfEnrollmentSwitch()).not.toBeChecked();
      expect(screen.queryByText(SELF_ENROLLMENT_HINT)).not.toBeInTheDocument();
    });

    it.each([true, false])('disables Self Enrollment with the hint for a stored Invitation only catalog (isAdmin=%s)', async (isAdmin) => {
      mockUseCurrentUser.mockReturnValue({ isAdmin });
      mockUseCatalogDetails.mockReturnValue({
        data: { ...mockCatalog, visibility: 'invitation_only', isSelfEnrollment: false },
      });

      renderWrapper(<CatalogSettingsForm catalogSlug="test-catalog" />);

      expect(getVisibilitySelect().value).toBe('invitation_only');
      expect(getSelfEnrollmentSwitch()).toBeDisabled();
      expect(getSelfEnrollmentSwitch()).not.toBeChecked();
      expect(screen.getByText(SELF_ENROLLMENT_HINT)).toBeInTheDocument();
    });

    it('shows the API 400 on Self Enrollment', async () => {
      const user = userEvent.setup();
      const apiMessage = 'Self Enrollment cannot be turned on for an Invitation only catalog.';
      const onSuccessMock = jest.fn();
      const mockMutate = jest.fn((_, options) => {
        options.onError({ response: { status: 400, data: { is_self_enrollment: [apiMessage] } } });
      });
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" onSuccess={onSuccessMock} />);
      expect(screen.queryByText(apiMessage)).not.toBeInTheDocument();

      await user.click(screen.getByText('Submit Form'));

      expect(await screen.findByText(apiMessage)).toBeInTheDocument();
      expect(onSuccessMock).not.toHaveBeenCalled();
    });

    it('does not show a field error for other API errors', async () => {
      const user = userEvent.setup();
      const mockMutate = jest.fn((_, options) => {
        options.onError({ response: { status: 500, data: { is_self_enrollment: ['Unexpected'] } } });
      });
      mockUseUpdateCatalog.mockReturnValue({ mutate: mockMutate });

      renderWrapper(<TestWrapper catalogSlug="test-catalog" />);
      await user.click(screen.getByText('Submit Form'));

      await waitFor(() => expect(mockMutate).toHaveBeenCalled());
      expect(screen.queryByText('Unexpected')).not.toBeInTheDocument();
    });
  });
});
