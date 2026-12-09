import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { updateCatalog } from './api';

jest.mock('@edx/frontend-platform/auth', () => ({
  getAuthenticatedHttpClient: jest.fn(),
}));

jest.mock('@edx/frontend-platform/logging', () => ({
  logError: jest.fn(),
}));

const mockHttpClient = {
  patch: jest.fn(),
};

describe('updateCatalog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthenticatedHttpClient as jest.Mock).mockReturnValue(mockHttpClient);
  });

  it('sends visibility and is_self_enrollment with their API names and values', async () => {
    mockHttpClient.patch.mockResolvedValue({ data: { id: 'c1', visibility: 'invitation_only', is_self_enrollment: false } });

    const result = await updateCatalog('c1', { visibility: 'invitation_only', isSelfEnrollment: false });

    expect(mockHttpClient.patch).toHaveBeenCalledWith(
      expect.stringMatching(/\/partner_catalog\/api\/v1\/manage\/catalogs\/c1\/$/),
      { visibility: 'invitation_only', is_self_enrollment: false },
    );
    expect(result).toEqual({ id: 'c1', visibility: 'invitation_only', isSelfEnrollment: false });
  });

  it('rethrows the API error so the form can show it', async () => {
    const error = {
      response: {
        status: 400,
        data: { is_self_enrollment: ['Self Enrollment cannot be turned on for an Invitation only catalog.'] },
      },
    };
    mockHttpClient.patch.mockRejectedValue(error);

    await expect(updateCatalog('c1', { isSelfEnrollment: true })).rejects.toBe(error);
  });
});
