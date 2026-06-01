import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let authService: AuthService;
  let prisma: PrismaService;

  const mockPrisma = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    role: {
      findUnique: jest.fn(),
    },
    buyer: { create: jest.fn() },
    seller: { create: jest.fn() },
    consentRecord: { create: jest.fn() },
    userSession: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    auditLog: { create: jest.fn() },
  };

  const mockJwtService = {
    sign: jest.fn(() => 'mock-token'),
    verify: jest.fn(() => ({ userId: '1', role: 'buyer' })),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(authService).toBeDefined();
  });

  describe('register', () => {
    const dto = { fullName: 'Test User', email: 'test@example.com', phone: '+919999999999', password: 'Test@123456', role: 'buyer', acceptTerms: true, consentForDpdp: true };

    it('should throw if email or phone already exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: '1', email: dto.email });
      await expect(authService.register(dto)).rejects.toThrow('Email or phone already registered');
    });

    it('should create a new user and return tokens', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.role.findUnique.mockResolvedValue({ id: 'role-buyer', name: 'buyer' });
      mockPrisma.user.create.mockResolvedValue({ id: 'new-id', email: dto.email, fullName: dto.fullName });
      mockPrisma.buyer.create.mockResolvedValue({});

      const result = await authService.register(dto);
      expect(result.email).toBe(dto.email);
      expect(result.userId).toBe('new-id');
      expect(mockPrisma.user.create).toHaveBeenCalled();
    });

    it('should throw for invalid role', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.role.findUnique.mockResolvedValue(null);
      await expect(authService.register(dto)).rejects.toThrow('Invalid role');
    });
  });

  describe('login', () => {
    it('should throw if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(authService.login('none@example.com', 'test')).rejects.toThrow('Invalid credentials');
    });

    it('should throw if account is suspended', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: '1', isActive: true, isSuspended: true, lockedUntil: null, passwordHash: '', failedLoginAttempts: 0 });
      await expect(authService.login('suspended@example.com', 'test')).rejects.toThrow('Account suspended');
    });
  });
});
