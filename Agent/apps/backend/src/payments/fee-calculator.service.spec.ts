import { Test, TestingModule } from '@nestjs/testing';
import { FeeCalculatorService } from './fee-calculator.service';
import { PrismaService } from '../prisma/prisma.service';

describe('FeeCalculatorService', () => {
  let service: FeeCalculatorService;
  let prisma: PrismaService;

  const mockPrisma = {
    systemConfig: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeeCalculatorService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<FeeCalculatorService>(FeeCalculatorService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should calculate fees with default values when no config exists', async () => {
    mockPrisma.systemConfig.findMany.mockResolvedValue([]);

    const result = await service.calculateFees(10000000);

    expect(result.platformFee).toBe(250000);
    expect(result.gst).toBe(45000);
    expect(result.tds).toBe(100000);
    expect(result.netAmount).toBe(9605000);
  });

  it('should calculate fees with custom config values', async () => {
    mockPrisma.systemConfig.findMany.mockResolvedValue([
      { configKey: 'platform_fee_percent', configValue: '2' },
      { configKey: 'tds_threshold', configValue: '5000000' },
      { configKey: 'gst_percent', configValue: '18' },
      { id: 'c1', description: null, isPublic: false, updatedBy: null, createdAt: new Date(), updatedAt: new Date() },
    ]);

    const result = await service.calculateFees(10000000);

    expect(result.platformFee).toBe(200000);
    expect(result.gst).toBe(36000);
    expect(result.tds).toBe(100000);
    expect(result.netAmount).toBe(9664000);
  });

  it('should not apply TDS for amounts below threshold', async () => {
    mockPrisma.systemConfig.findMany.mockResolvedValue([]);

    const result = await service.calculateFees(3000000);

    expect(result.platformFee).toBe(75000);
    expect(result.gst).toBe(13500);
    expect(result.tds).toBe(0);
    expect(result.netAmount).toBe(2911500);
  });

  it('should handle edge case of zero amount', async () => {
    mockPrisma.systemConfig.findMany.mockResolvedValue([]);

    const result = await service.calculateFees(0);

    expect(result.platformFee).toBe(0);
    expect(result.gst).toBe(0);
    expect(result.tds).toBe(0);
    expect(result.netAmount).toBe(0);
  });
});
