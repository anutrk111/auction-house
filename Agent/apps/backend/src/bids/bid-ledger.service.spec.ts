import { Test, TestingModule } from '@nestjs/testing';
import { BidLedgerService } from './bid-ledger.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BidLedgerService', () => {
  let service: BidLedgerService;
  let prisma: PrismaService;

  const mockPrisma = {
    bidLedger: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BidLedgerService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<BidLedgerService>(BidLedgerService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create a ledger entry with genesis hash for first entry', async () => {
    mockPrisma.bidLedger.findFirst.mockResolvedValue(null);
    mockPrisma.bidLedger.create.mockResolvedValue({ id: 'ledger-1' });

    const result = await service.createLedgerEntry({
      auctionId: 'auction-1',
      bidId: 'bid-1',
      buyerId: 'buyer-1',
      amount: 1000000,
      timestamp: new Date(),
      previousHighestBid: null,
    });

    expect(result.sequenceNumber).toBe(1);
    expect(result.currentHash).toBeDefined();
    expect(result.currentHash.length).toBe(64);

    const createCall = mockPrisma.bidLedger.create.mock.calls[0][0];
    expect(createCall.data.sequenceNumber).toBe(1);
    expect(createCall.data.previousHash).toBeDefined();
    expect(createCall.data.previousHash.length).toBe(64);
  });

  it('should create a ledger entry with previous hash from last entry', async () => {
    const previousHash = 'a'.repeat(64);
    mockPrisma.bidLedger.findFirst.mockResolvedValue({
      sequenceNumber: 1,
      currentHash: previousHash,
    });
    mockPrisma.bidLedger.create.mockResolvedValue({ id: 'ledger-2' });

    const result = await service.createLedgerEntry({
      auctionId: 'auction-1',
      bidId: 'bid-2',
      buyerId: 'buyer-2',
      amount: 2000000,
      timestamp: new Date(),
      previousHighestBid: 1000000,
    });

    expect(result.sequenceNumber).toBe(2);
    const createCall = mockPrisma.bidLedger.create.mock.calls[0][0];
    expect(createCall.data.previousHash).toBe(previousHash);
  });

  it('should verify a valid chain', async () => {
    const genesisHash = 'a'.repeat(64);
    const firstEntry = {
      id: 'l1',
      auctionId: 'auction-1',
      sequenceNumber: 1,
      previousHash: genesisHash,
      currentHash: 'b'.repeat(64),
      dataJson: { bidId: 'b1', auctionId: 'auction-1', buyerId: 'u1', amount: 1000000, timestamp: new Date().toISOString(), previousHighestBid: null },
      nonce: 'nonce1',
    };
    mockPrisma.bidLedger.findMany.mockResolvedValue([firstEntry]);

    const result = await service.verifyChain('auction-1');
    expect(result.entries).toBe(1);
  });

  it('should detect hash manipulation', async () => {
    const genesisHash = 'a'.repeat(64);
    const tamperedEntry = {
      id: 'l1',
      auctionId: 'auction-1',
      sequenceNumber: 1,
      previousHash: genesisHash,
      currentHash: 'tamperedhash',
      dataJson: { bidId: 'b1', auctionId: 'auction-1', buyerId: 'u1', amount: 1000000, timestamp: new Date().toISOString(), previousHighestBid: null },
      nonce: 'nonce1',
    };
    mockPrisma.bidLedger.findMany.mockResolvedValue([tamperedEntry]);

    const result = await service.verifyChain('auction-1');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
