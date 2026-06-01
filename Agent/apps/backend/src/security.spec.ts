process.env.ENCRYPTION_KEY = 'test-encryption-key-32chars!!!!!!';

import { Test, TestingModule } from '@nestjs/testing';
import { BidsService } from './bids/bids.service';
import { KycService } from './kyc/kyc.service';
import { PropertiesService } from './properties/properties.service';
import { FraudController } from './fraud/fraud.controller';
import { PrismaService } from './prisma/prisma.service';
import { RedisService } from './common/redis/redis.service';
import { BidLedgerService } from './bids/bid-ledger.service';
import { AuctionGateway } from './auctions/auction.gateway';
import { NotificationsService } from './notifications/notifications.service';

// ---- MOCKS ----
function createMockPrisma(): any {
  const mock: any = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    seller: {
      findUnique: jest.fn(),
    },
    buyer: {
      findUnique: jest.fn(),
    },
    property: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    propertyDocument: {
      findFirst: jest.fn(),
    },
    deposit: {
      findFirst: jest.fn(),
    },
    bid: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    auction: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    kycRecord: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    consentRecord: {
      create: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    role: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn((cb: any) => cb(mock)),
  };
  return mock;
}

describe('Security — BidsService', () => {
  let bidsService: BidsService;
  let prisma: any;

  const mockRedis = {
    acquireLock: jest.fn().mockResolvedValue(true),
    releaseLock: jest.fn(),
    generateLockToken: jest.fn().mockReturnValue('token'),
  };
  const mockGateway = { emitBidPlaced: jest.fn(), emitAuctionExtended: jest.fn() };
  const mockLedger = { createLedgerEntry: jest.fn().mockResolvedValue({ currentHash: 'hash' }) };
  const mockNotifications = { createNotification: jest.fn() };

  beforeEach(async () => {
    prisma = createMockPrisma();
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BidsService,
        { provide: PrismaService, useValue: prisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: BidLedgerService, useValue: mockLedger },
        { provide: AuctionGateway, useValue: mockGateway },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    bidsService = module.get<BidsService>(BidsService);
  });

  it('should block support role from bidding', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1', isSuspended: false, kycStatus: 'verified',
      role: { name: 'support' },
      buyer: { id: 'buyer-1' },
    });
    prisma.auction.findUnique.mockResolvedValue({
      id: 'auction-1', status: 'active', currentHighestBid: null,
      reservePrice: 1000, minBidIncrement: 100, depositAmount: 0,
      seller: { userId: 'seller-1' },
    });
    await expect(bidsService.place('user-1', { auctionId: 'auction-1', amount: 1500 }))
      .rejects.toThrow('Support and investigator roles cannot place bids');
  });

  it('should block investigator role from bidding', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-2', isSuspended: false, kycStatus: 'verified',
      role: { name: 'investigator' },
      buyer: { id: 'buyer-2' },
    });
    prisma.auction.findUnique.mockResolvedValue({
      id: 'auction-2', status: 'active', currentHighestBid: null,
      reservePrice: 1000, minBidIncrement: 100, depositAmount: 0,
      seller: { userId: 'seller-2' },
    });
    await expect(bidsService.place('user-2', { auctionId: 'auction-2', amount: 1500 }))
      .rejects.toThrow('Support and investigator roles cannot place bids');
  });

  it('should allow buyer role to bid', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-3', isSuspended: false, kycStatus: 'verified',
      role: { name: 'buyer' },
      buyer: { id: 'buyer-3' },
    });
    const mockDecimal = (n: number) => ({ toNumber: () => n, toString: () => String(n) });
    prisma.auction.findUnique.mockResolvedValue({
      id: 'auction-3', status: 'active', currentHighestBid: null,
      reservePrice: mockDecimal(1000), minBidIncrement: mockDecimal(100), depositAmount: 0, totalBids: 0,
      autoExtendEnabled: false, startTime: new Date(), endTime: new Date(Date.now() + 3600000),
      seller: { userId: 'seller-3' },
      property: { title: 'Test Property' },
    });
    prisma.bid.create.mockResolvedValue({ id: 'bid-1', amount: 1500, status: 'active', position: 1 });
    const result = await bidsService.place('user-3', { auctionId: 'auction-3', amount: 1500 });
    expect(result).toBeDefined();
  });
});

describe('Security — KycService', () => {
  let kycService: KycService;
  let prisma: any;

  beforeEach(async () => {
    prisma = createMockPrisma();
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KycService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    kycService = module.get<KycService>(KycService);
  });

  it('should reject KYC submission without DPDP consent', async () => {
    prisma.kycRecord.findUnique.mockResolvedValue(null);
    await expect(kycService.submitKyc('user-1', {
      fullName: 'Test',
      consentDpdp: false,
    })).rejects.toThrow('DPDP consent is required to process KYC');
  });

  it('should accept KYC submission with DPDP consent', async () => {
    prisma.kycRecord.findUnique.mockResolvedValue(null);
    prisma.kycRecord.create.mockResolvedValue({ id: 'kyc-1', status: 'pending' });
    prisma.user.update.mockResolvedValue({});
    prisma.consentRecord.create.mockResolvedValue({});
    const result = await kycService.submitKyc('user-1', {
      fullName: 'Test User',
      panNumber: 'ABCDE1234F',
      aadhaarNumber: '123412341234',
      consentDpdp: true,
    });
    expect(result.status).toBe('pending');
  });
});

describe('Security — PropertiesService signed URL', () => {
  let propertiesService: PropertiesService;
  let prisma: any;

  beforeEach(async () => {
    prisma = createMockPrisma();
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    propertiesService = module.get<PropertiesService>(PropertiesService);
  });

  it('should throw Forbidden for unrelated user accessing document', async () => {
    prisma.propertyDocument.findFirst.mockResolvedValue({ id: 'doc-1', propertyId: 'prop-1' });
    prisma.property.findUnique.mockResolvedValue({ id: 'prop-1', sellerId: 'seller-1' });
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      role: { name: 'buyer' },
    });
    prisma.seller.findUnique.mockResolvedValue(null);
    prisma.buyer.findUnique.mockResolvedValue({ id: 'buyer-1', userId: 'user-1' });
    prisma.deposit.findFirst.mockResolvedValue(null);
    prisma.bid.findFirst.mockResolvedValue(null);

    await expect(propertiesService.getDocumentSignedUrl('prop-1', 'doc-1', 'user-1'))
      .rejects.toThrow('You do not have access to this document');
  });

  it('should allow admin to access any document', async () => {
    prisma.propertyDocument.findFirst.mockResolvedValue({ id: 'doc-1', propertyId: 'prop-1' });
    prisma.property.findUnique.mockResolvedValue({ id: 'prop-1', sellerId: 'seller-1' });
    prisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      role: { name: 'admin' },
    });
    const result = await propertiesService.getDocumentSignedUrl('prop-1', 'doc-1', 'admin-1');
    expect(result.documentId).toBe('doc-1');
  });
});

describe('Security — FraudController score ownership', () => {
  let fraudController: FraudController;
  let mockFraudService: any;

  beforeEach(async () => {
    mockFraudService = {
      scoringService: { getScore: jest.fn() },
      getEvents: jest.fn(),
      getEvent: jest.fn(),
      updateEvent: jest.fn(),
      flagUser: jest.fn(),
    };

    fraudController = new FraudController(mockFraudService);
  });

  it('should allow user to query their own score', async () => {
    const user = { userId: 'user-1' };
    mockFraudService.scoringService.getScore.mockResolvedValue({ score: 50 });
    const result = await fraudController.getScore('user-1', user as any);
    expect(result).toBeDefined();
  });

  it('should throw 403 when buyer queries another user score', () => {
    const user = { userId: 'user-1' };
    expect(() => fraudController.getScore('user-2', user as any)).toThrow('You can only view your own fraud score');
  });

  it('should allow admin to query any score', async () => {
    const user = { userId: 'admin-1', role: 'admin' };
    mockFraudService.scoringService.getScore.mockResolvedValue({ score: 30 });
    const result = await fraudController.getScore('user-2', user as any);
    expect(result).toBeDefined();
  });
});
