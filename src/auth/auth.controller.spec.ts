jest.mock('jose', () => ({
  CompactEncrypt: class {
    setProtectedHeader() {
      return this;
    }

    async encrypt() {
      return 'mock-jwe';
    }
  },
  compactDecrypt: jest.fn().mockResolvedValue({
    plaintext: Buffer.from('{}'),
  }),
}));

import { AuthController } from './auth.controller';

describe('AuthController', () => {
  const authService = {
    register: jest.fn(),
    login: jest.fn(),
  };
  const fingerprintService = {
    resolveRequestFingerprint: jest.fn().mockReturnValue('resolved-fp'),
  };

  let controller: AuthController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AuthController(authService as any, fingerprintService as any);
  });

  it('returns JSON:API user data when registering', async () => {
    authService.register.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      firstName: 'Test',
      lastName: 'User',
    });

    await expect(controller.register({} as any)).resolves.toEqual({
      data: {
        type: 'users',
        id: 'user-1',
        attributes: {
          email: 'user@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      },
    });
  });

  it('resolves fingerprint and passes it to AuthService.login', async () => {
    const request = { user: { id: 'user-1' }, headers: {} };
    authService.login.mockResolvedValue({ access_token: 'token' });

    await expect(controller.login(request as any, {} as any)).resolves.toEqual({
      access_token: 'token',
    });
    expect(fingerprintService.resolveRequestFingerprint).toHaveBeenCalledWith(request);
    expect(authService.login).toHaveBeenCalledWith(request.user, 'resolved-fp');
  });

  it('returns the authenticated profile payload', () => {
    const result = controller.getProfile({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        firstName: 'Test',
        lastName: 'User',
      },
    });

    expect(result).toEqual({
      data: {
        type: 'users',
        id: 'user-1',
        attributes: {
          email: 'user@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      },
    });
  });
});
