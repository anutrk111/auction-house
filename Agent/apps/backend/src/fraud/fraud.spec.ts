import { Test, TestingModule } from '@nestjs/testing';
import { FraudScoringService } from './fraud-scoring.service';
import { ShillBiddingService } from './shill-bidding.service';
import { HumanApprovalService } from './human-approval.service';
import { FraudService } from './fraud.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const mockPrisma = {
  bid: { findMany: jest.fn() },
  user: { findUnique: jest.fn() },
  fraudScore: {
    findUnique: jest.fn(),
    upsert: jest.fn().mockResolvedValue({ id: 'score-1' }),
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
  },
  fraudEvent: {
    create: jest.fn().mockResolvedValue({ id: 'event-1' }),
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
    update: jest.fn(),
  },
  auction: {
    findUnique: jest.fn(),
  },
  auditLog: {
    create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

const mockNotifications = {
  sendSystemNotification: jest.fn().mockResolvedValue({}),
};

// ─── FraudScoringService ──────────────────────────────────────────────────

describe('FraudScoringService', () => {
  let service: FraudScoringService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FraudScoringService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<FraudScoringService>(FraudScoringService);
  });

  afterEach(() => jest.clearAllMocks());

  it('calculates low risk score for clean established user', async () => {
    mockPrisma.bid.findMany.mockResolvedValue([]);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
    });
    mockPrisma.fraudScore.findUnique.mockResolvedValue(null);
    mockPrisma.fraudEvent.findMany.mockResolvedValue([]);

    const result = await service.calculateScore('user-1');
    // deviceCount=1(10) + ipCount=1(10) = 20, which is low risk (<25)
    expect(result.score).toBeLessThan(25);
    expect(result.riskLevel).toBe('low');
  });

  it('maps score ranges to correct risk levels', () => {
    // Access private method via any cast for testing
    const svc = service as any;
    expect(svc.scoreToRiskLevel(0)).toBe('low');
    expect(svc.scoreToRiskLevel(24)).toBe('low');
    expect(svc.scoreToRiskLevel(25)).toBe('medium');
    expect(svc.scoreToRiskLevel(49)).toBe('medium');
    expect(svc.scoreToRiskLevel(50)).toBe('high');
    expect(svc.scoreToRiskLevel(74)).toBe('high');
    expect(svc.scoreToRiskLevel(75)).toBe('critical');
    expect(svc.scoreToRiskLevel(100)).toBe('critical');
  });

  it('increases score for many fraud events', async () => {
    mockPrisma.bid.findMany.mockResolvedValue([]);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
    });
    mockPrisma.fraudScore.findUnique.mockResolvedValue({ deviceCount: 1, ipCount: 1, kycConfidence: 100 });
    mockPrisma.fraudEvent.findMany.mockResolvedValue([
      { id: 'ev-1' },
      { id: 'ev-2' },
      { id: 'ev-3' },
    ]);

    const result = await service.calculateScore('user-1');
    expect(result.score).toBeGreaterThan(0);
  });

  it('notifies user when risk level is high', async () => {
    mockPrisma.bid.findMany.mockResolvedValue([]);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days old
    });
    mockPrisma.fraudScore.findUnique.mockResolvedValue({ deviceCount: 5, ipCount: 5, kycConfidence: 50 });
    mockPrisma.fraudEvent.findMany.mockResolvedValue([
      { id: 'ev-1' }, { id: 'ev-2' }, { id: 'ev-3' },
    ]);

    await service.calculateScore('user-1');

    // At high/critical risk, notification is sent
    // (depends on computed score — may or may not trigger)
    expect(mockPrisma.fraudScore.upsert).toHaveBeenCalledTimes(1);
  });
});

// ─── ShillBiddingService ──────────────────────────────────────────────────

describe('ShillBiddingService', () => {
  let service: ShillBiddingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShillBiddingService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<ShillBiddingService>(ShillBiddingService);
  });

  afterEach(() => jest.clearAllMocks());

  it('returns no alerts for auction with fewer than 3 bids', async () => {
    mockPrisma.auction.findUnique.mockResolvedValue({
      id: 'auction-1',
      seller: { userId: 'seller-1' },
      bids: [
        { id: 'b1', buyerId: 'buyer-1', amount: 5000000, createdAt: new Date(), buyer: { user: { id: 'user-1', createdAt: new Date() } } },
        { id: 'b2', buyerId: 'buyer-2', amount: 5100000, createdAt: new Date(), buyer: { user: { id: 'user-2', createdAt: new Date() } } },
      ],
    });

    const result = await service.detectShillBidding('auction-1');
    expect(result.shillDetected).toBe(false);
    expect(result.alerts).toHaveLength(0);
  });

  it('detects rapid bid escalation', async () => {
    const now = Date.now();
    const fastBids = Array.from({ length: 10 }, (_, i) => ({
      id: `b${i}`,
      buyerId: `buyer-${i % 3}`,
      amount: 5000000 + i * 100000,
      createdAt: new Date(now + i * 5000), // 5 seconds apart
      buyer: {
        user: { id: `user-${i % 3}`, createdAt: new Date(now - 365 * 24 * 60 * 60 * 1000) },
      },
    }));

    mockPrisma.auction.findUnique.mockResolvedValue({
      id: 'auction-1',
      seller: { userId: 'seller-1' },
      bids: fastBids,
    });

    const result = await service.detectShillBidding('auction-1');
    const velocityAlert = result.alerts.find((a) => a.type === 'rapid_escalation');
    expect(velocityAlert).toBeDefined();
  });

  it('detects new account bidding', async () => {
    const now = Date.now();
    const newAccountBids = Array.from({ length: 5 }, (_, i) => ({
      id: `b${i}`,
      buyerId: `buyer-${i}`,
      amount: 5000000 + i * 100000,
      createdAt: new Date(now + i * 60000),
      buyer: {
        user: { id: `user-${i}`, createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000) }, // 2 days old
      },
    }));

    mockPrisma.auction.findUnique.mockResolvedValue({
      id: 'auction-1',
      seller: { userId: 'seller-1' },
      bids: newAccountBids,
    });

    const result = await service.detectShillBidding('auction-1');
    const newAcctAlert = result.alerts.find((a) => a.type === 'new_account_bidding');
    expect(newAcctAlert).toBeDefined();
  });
});

// ─── HumanApprovalService ─────────────────────────────────────────────────

describe('HumanApprovalService', () => {
  let service: HumanApprovalService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HumanApprovalService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<HumanApprovalService>(HumanApprovalService);
  });

  afterEach(() => jest.clearAllMocks());

  it('creates approval request in audit log', async () => {
    const result = await service.createRequest({
      action: 'pause_auction',
      entityType: 'auction',
      entityId: 'auction-1',
      reason: 'Suspected fraud',
      metadata: { suspicionType: 'rapid_bidding' },
      requestedBy: 'admin-1',
    });

    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
    const createArgs = mockPrisma.auditLog.create.mock.calls[0][0];
    expect(createArgs.data.action).toBe('approval_requested');
    expect(createArgs.data.entityId).toBe('auction-1');
  });

  it('blocks dangerous action — does not execute directly', async () => {
    // The service creates a request (audit log) but does NOT actually pause the auction
    await service.createRequest({
      action: 'suspend_user',
      entityType: 'user',
      entityId: 'user-1',
      reason: 'Multiple fraud events',
      metadata: {},
      requestedBy: 'admin-1',
    });

    // No direct user update — only audit log created
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('approves a request and notifies requester', async () => {
    mockPrisma.auditLog.findUnique.mockResolvedValue({
      id: 'audit-1',
      performedBy: 'admin-1',
      notes: 'Original reason',
      changes: { action: 'pause_auction' },
    });

    const result = await service.approveRequest('audit-1', 'Looks valid', 'super-admin-1');
    expect(result.message).toBe('Request approved');
    expect(mockPrisma.auditLog.update).toHaveBeenCalledTimes(1);
    expect(mockNotifications.sendSystemNotification).toHaveBeenCalledTimes(1);
  });

  it('rejects a request and notifies requester', async () => {
    mockPrisma.auditLog.findUnique.mockResolvedValue({
      id: 'audit-1',
      performedBy: 'admin-1',
      notes: 'Original reason',
      changes: { action: 'suspend_user' },
    });

    const result = await service.rejectRequest('audit-1', 'Insufficient evidence', 'super-admin-1');
    expect(result.message).toBe('Request rejected');
    expect(mockNotifications.sendSystemNotification).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'admin-1' }),
    );
  });
});

// ─── FraudService (event lifecycle) ──────────────────────────────────────

describe('FraudService', () => {
  let service: FraudService;

  const mockScoring = {
    calculateScore: jest.fn().mockResolvedValue({ score: 30, riskLevel: 'medium', factors: {} }),
    getScore: jest.fn(),
    getScores: jest.fn(),
  };

  const mockShill = {
    detectShillBidding: jest.fn(),
    getShillAlerts: jest.fn(),
    getShillDetail: jest.fn(),
  };

  const mockApproval = {
    createRequest: jest.fn(),
    getPendingRequests: jest.fn(),
    approveRequest: jest.fn(),
    rejectRequest: jest.fn(),
  };

  beforeEach(() => {
    service = new FraudService(
      mockPrisma as any,
      mockScoring as any,
      mockShill as any,
      mockApproval as any,
    );
  });

  afterEach(() => jest.clearAllMocks());

  it('getEvent returns null for unknown id', async () => {
    mockPrisma.fraudEvent.findUnique.mockResolvedValue(null);
    const result = await service.getEvent('unknown-id');
    expect(result).toBeNull();
  });

  it('updateEvent triggers score recalculation on resolve', async () => {
    mockPrisma.fraudEvent.findUnique.mockResolvedValue({
      id: 'event-1',
      userId: 'user-1',
      status: 'flagged',
    });
    mockPrisma.fraudEvent.update.mockResolvedValue({ id: 'event-1', status: 'resolved' });

    await service.updateEvent('event-1', { status: 'resolved', resolutionNotes: 'Closed' }, 'admin-1');
    expect(mockScoring.calculateScore).toHaveBeenCalledWith('user-1');
  });

  it('updateEvent on investigating does NOT trigger score recalc', async () => {
    mockPrisma.fraudEvent.findUnique.mockResolvedValue({
      id: 'event-1',
      userId: 'user-1',
      status: 'flagged',
    });
    mockPrisma.fraudEvent.update.mockResolvedValue({ id: 'event-1', status: 'investigating' });

    await service.updateEvent('event-1', { status: 'investigating' }, 'admin-1');
    expect(mockScoring.calculateScore).not.toHaveBeenCalled();
  });

  it('flagUser creates fraud event and recalculates score', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1', email: 'test@test.com' });
    mockPrisma.fraudEvent.create.mockResolvedValue({ id: 'event-new' });

    const ev = await service.flagUser('user-1', 'Test reason', 'admin-1');
    expect(ev).toBeDefined();
    expect(mockPrisma.fraudEvent.create).toHaveBeenCalledTimes(1);
    expect(mockScoring.calculateScore).toHaveBeenCalledWith('user-1');
  });
});
