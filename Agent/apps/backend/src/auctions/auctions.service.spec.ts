import { Test, TestingModule } from '@nestjs/testing';
import { AuctionsService } from './auctions.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { AuctionGateway } from './auction.gateway';
import { CertificatesService } from '../certificates/certificates.service';

describe('AuctionsService', () => {
  let service: AuctionsService;

  const mockTx = {
    property: { findUnique: jest.fn(), update: jest.fn() },
    auction: { findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    bid: { update: jest.fn(), updateMany: jest.fn() },
    deposit: { updateMany: jest.fn() },
    auditLog: { create: jest.fn() },
    auctionCertificate: { create: jest.fn() },
  };

  const mockPrisma: Record<string, any> = {
    property: {
      findUnique: jest.fn(),
    },
    auction: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    bid: {
      update: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
    },
    deposit: {
      updateMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn((fn: any) => fn(mockTx)),
  };

  const mockRedis = {
    acquireLock: jest.fn(),
    releaseLock: jest.fn(),
    generateLockToken: jest.fn(),
  };

  const mockGateway = {
    emitAuctionEnded: jest.fn(),
    emitAuctionCancelled: jest.fn(),
    emitBidPlaced: jest.fn(),
  };

  const mockCertificates = {
    generateCertificate: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuctionsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: AuctionGateway, useValue: mockGateway },
        { provide: CertificatesService, useValue: mockCertificates },
      ],
    }).compile();

    service = module.get<AuctionsService>(AuctionsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const property = {
      id: 'prop-1',
      seller: { userId: 'seller-1' },
      status: 'verified',
    };

    it('should create a scheduled auction for future start time', async () => {
      mockPrisma.property.findUnique.mockResolvedValue(property);
      mockPrisma.auction.findFirst.mockResolvedValue(null);
      mockPrisma.auction.create.mockResolvedValue({ id: 'auction-1', status: 'scheduled' });

      const futureDate = new Date(Date.now() + 86400000);
      const result = await service.create('seller-1', {
        propertyId: 'prop-1',
        startTime: futureDate.toISOString(),
        endTime: new Date(Date.now() + 172800000).toISOString(),
        reservePrice: 10000000,
        minBidIncrement: 100000,
        depositAmount: 500000,
      });

      expect(result.auctionId).toBe('auction-1');
      expect(result.status).toBe('scheduled');
    });

    it('should create an active auction for past start time', async () => {
      mockPrisma.property.findUnique.mockResolvedValue(property);
      mockPrisma.auction.findFirst.mockResolvedValue(null);
      mockPrisma.auction.create.mockResolvedValue({ id: 'auction-2', status: 'active' });

      const pastDate = new Date(Date.now() - 3600000);
      const result = await service.create('seller-1', {
        propertyId: 'prop-1',
        startTime: pastDate.toISOString(),
        endTime: new Date(Date.now() + 86400000).toISOString(),
        reservePrice: 5000000,
        minBidIncrement: 50000,
        depositAmount: 250000,
      });

      expect(result.status).toBe('active');
    });

    it('should reject if property not found', async () => {
      mockPrisma.property.findUnique.mockResolvedValue(null);
      await expect(service.create('seller-1', {
        propertyId: 'bad-id',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 86400000).toISOString(),
        reservePrice: 10000000,
        minBidIncrement: 100000,
        depositAmount: 500000,
      })).rejects.toThrow('Property not found');
    });

    it('should reject if seller does not own property', async () => {
      mockPrisma.property.findUnique.mockResolvedValue({ id: 'prop-1', seller: { userId: 'other-user' }, status: 'verified' });
      await expect(service.create('seller-1', {
        propertyId: 'prop-1',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 86400000).toISOString(),
        reservePrice: 10000000,
        minBidIncrement: 100000,
        depositAmount: 500000,
      })).rejects.toThrow('You do not own this property');
    });

    it('should reject if property not verified', async () => {
      mockPrisma.property.findUnique.mockResolvedValue({ id: 'prop-1', seller: { userId: 'seller-1' }, status: 'draft' });
      await expect(service.create('seller-1', {
        propertyId: 'prop-1',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 86400000).toISOString(),
        reservePrice: 10000000,
        minBidIncrement: 100000,
        depositAmount: 500000,
      })).rejects.toThrow('Property must be verified');
    });

    it('should reject if startTime >= endTime', async () => {
      mockPrisma.property.findUnique.mockResolvedValue(property);
      mockPrisma.auction.findFirst.mockResolvedValue(null);
      await expect(service.create('seller-1', {
        propertyId: 'prop-1',
        startTime: new Date(Date.now() + 86400000).toISOString(),
        endTime: new Date(Date.now()).toISOString(),
        reservePrice: 10000000,
        minBidIncrement: 100000,
        depositAmount: 500000,
      })).rejects.toThrow('startTime must be before endTime');
    });
  });

  describe('endEarly', () => {
    it('should end an active auction and select winner', async () => {
      const auction = {
        id: 'auction-1',
        propertyId: 'prop-1',
        sellerId: 'seller-1',
        status: 'active',
        totalBids: 5,
        bids: [
          { id: 'bid-1', buyerId: 'buyer-1', amount: { toNumber: () => 12000000 }, status: 'active' },
        ],
        property: { title: 'Test Property' },
      };
      mockPrisma.auction.findUnique.mockResolvedValue(auction);
      mockCertificates.generateCertificate.mockResolvedValue({ id: 'cert-1' });

      const result = await service.endEarly('auction-1', 'admin-1', 'Admin decision');
      expect(result.status).toBe('ended');
      expect(result.winnerId).toBe('buyer-1');
      expect(result.winningBid).toBe(12000000);
    });

    it('should reject if auction not active', async () => {
      mockPrisma.auction.findUnique.mockResolvedValue({ id: 'auction-1', status: 'draft', bids: [], property: { title: 'Test' } });
      await expect(service.endEarly('auction-1', 'admin-1', 'test')).rejects.toThrow('Only active auctions can be ended early');
    });
  });
});
