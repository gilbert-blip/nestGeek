import { ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const prisma = {
    user: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
  };

  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsersService(prisma as any);
  });

  it('creates a user and hides the password', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: 'user-1',
      ...data,
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    }));

    const result = await service.create({
      email: 'user@example.com',
      password: 'secret123',
      firstName: 'Test',
      lastName: 'User',
    });

    expect(result).toEqual(expect.objectContaining({
      id: 'user-1',
      email: 'user@example.com',
      firstName: 'Test',
      lastName: 'User',
    }));
    expect((result as any).password).toBeUndefined();

    const createCall = prisma.user.create.mock.calls[0][0];
    expect(await bcrypt.compare('secret123', createCall.data.password)).toBe(true);
  });

  it('rejects duplicate emails on create', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing-user' });
    await expect(service.create({
      email: 'user@example.com',
      password: 'secret123',
      firstName: 'Test',
      lastName: 'User',
    })).rejects.toBeInstanceOf(ConflictException);
  });

  it('finds users by email and id', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
    await expect(service.findByEmail('user@example.com')).resolves.toEqual({ id: 'user-1' });
    await expect(service.findById('user-1')).resolves.toEqual({ id: 'user-1' });
  });

  it('returns all users without passwords', async () => {
    prisma.user.findMany.mockResolvedValue([{ id: 'user-1', email: 'user@example.com' }]);
    await expect(service.findAll()).resolves.toEqual([{ id: 'user-1', email: 'user@example.com' }]);
  });
});
