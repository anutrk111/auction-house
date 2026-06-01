import { Test, TestingModule } from '@nestjs/testing';
import { KycService } from './kyc.service';
import { PrismaService } from '../prisma/prisma.service';

describe('KycService', () => {
  let service: KycService;
  let prisma: PrismaService;

  const mockPrisma = {
    kycRecord: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    consentRecord: {
      create: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KycService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<KycService>(KycService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getKycStatus', () => {
    it('should return kyc status for user', async () => {
      mockPrisma.kycRecord.findUnique.mockResolvedValue({
        id: 'kyc-1',
        userId: 'user-1',
        status: 'approved',
        panLast4: null,
        panVerified: true,
        aadhaarLast4: null,
        aadhaarVerified: true,
        rejectionReason: null,
        submittedAt: new Date(),
        verifiedAt: new Date(),
      });
      const result = await service.getKycStatus('user-1');
      expect(result.status).toBe('approved');
    });

    it('should return not_submitted if no record', async () => {
      mockPrisma.kycRecord.findUnique.mockResolvedValue(null);
      const result = await service.getKycStatus('user-1');
      expect(result.status).toBe('not_submitted');
    });
  });
});
