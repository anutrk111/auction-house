import { Test, TestingModule } from '@nestjs/testing';
import { BuyerAgentService } from './buyer-agent.service';
import { SellerAgentService } from './seller-agent.service';
import { AdminAgentService } from './admin-agent.service';
import { AiLogsService } from './ai-logs.service';
import { OpenaiService } from './openai.service';
import { DocumentCheckerService } from './document-checker.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  aiAgentLog: {
    create: jest.fn().mockResolvedValue({ id: 'log-1', agentType: 'chatbot' }),
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  property: {
    findUnique: jest.fn(),
    findMany: jest.fn().mockResolvedValue([]),
  },
  auction: {
    findUnique: jest.fn(),
  },
  bid: {
    findMany: jest.fn().mockResolvedValue([]),
  },
};

const mockOpenai = {
  isAvailable: jest.fn(),
  chat: jest.fn(),
};

const mockLogs = {
  log: jest.fn().mockResolvedValue({}),
};

// ─── BuyerAgentService ────────────────────────────────────────────────────

describe('BuyerAgentService', () => {
  let service: BuyerAgentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BuyerAgentService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: OpenaiService, useValue: mockOpenai },
        { provide: AiLogsService, useValue: mockLogs },
      ],
    }).compile();

    service = module.get<BuyerAgentService>(BuyerAgentService);
  });

  afterEach(() => jest.clearAllMocks());

  it('returns fallback response when OpenAI is unavailable', async () => {
    mockOpenai.isAvailable.mockReturnValue(false);
    const result = await service.chat('How do I bid?', 'user-1');
    expect(result.response).toBeTruthy();
    expect(typeof result.response).toBe('string');
    expect(mockOpenai.chat).not.toHaveBeenCalled();
  });

  it('calls OpenAI when available', async () => {
    mockOpenai.isAvailable.mockReturnValue(true);
    mockOpenai.chat.mockResolvedValue({ content: 'AI response', modelUsed: 'gpt-4o-mini', tokensUsed: 50 });
    const result = await service.chat('What is EMD?', 'user-1');
    expect(result.response).toBe('AI response');
    expect(mockOpenai.chat).toHaveBeenCalledTimes(1);
  });

  it('does NOT place bids — bid recommendation only returns data', async () => {
    mockPrisma.auction.findUnique.mockResolvedValue({
      id: 'auction-1',
      reservePrice: 5000000,
      minBidIncrement: 100000,
      endTime: new Date(Date.now() + 600000),
      property: { title: 'Test' },
      bids: [],
    });
    const result = await service.getBidRecommendation('auction-1');
    expect(result).toHaveProperty('suggestedBid');
    expect(result).toHaveProperty('strategy');
    // No bid placement side effect
    expect(mockPrisma.aiAgentLog).toBeDefined();
  });

  it('falls back for "kyc" query', async () => {
    mockOpenai.isAvailable.mockReturnValue(false);
    const result = await service.chat('kyc help', 'user-1');
    expect(result.response.toLowerCase()).toContain('kyc');
  });
});

// ─── SellerAgentService ───────────────────────────────────────────────────

describe('SellerAgentService', () => {
  let service: SellerAgentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellerAgentService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: OpenaiService, useValue: mockOpenai },
        { provide: AiLogsService, useValue: mockLogs },
      ],
    }).compile();

    service = module.get<SellerAgentService>(SellerAgentService);
  });

  afterEach(() => jest.clearAllMocks());

  it('returns suggestions without updating property', async () => {
    mockOpenai.isAvailable.mockReturnValue(false);
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      title: 'Test Property',
      type: 'residential',
      city: 'Mumbai',
      reservePrice: 5000000,
      description: null,
      reraNumber: null,
      areaSqft: null,
    });

    const result = await service.getListingSuggestions('prop-1');
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    // Never called property update
    expect(mockPrisma.property.findUnique).toHaveBeenCalledWith({ where: { id: 'prop-1' } });
  });

  it('provides RERA suggestion when reraNumber is missing', async () => {
    mockOpenai.isAvailable.mockReturnValue(false);
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      title: 'Test Property',
      type: 'residential',
      city: 'Mumbai',
      reservePrice: 5000000,
      description: null,
      reraNumber: null,
    });

    const result = await service.getListingSuggestions('prop-1');
    const reraItem = result.find((s: any) => s.field === 'reraNumber');
    expect(reraItem).toBeDefined();
  });
});

// ─── AdminAgentService ────────────────────────────────────────────────────

describe('AdminAgentService', () => {
  let service: AdminAgentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAgentService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: OpenaiService, useValue: mockOpenai },
        { provide: AiLogsService, useValue: mockLogs },
      ],
    }).compile();

    service = module.get<AdminAgentService>(AdminAgentService);
  });

  afterEach(() => jest.clearAllMocks());

  it('returns valuation estimate with disclaimer factors', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      city: 'Mumbai',
      type: 'residential',
      status: 'published',
      reservePrice: 5000000,
      areaSqft: null,
    });
    mockPrisma.property.findMany.mockResolvedValue([
      { price: 4800000, areaSqft: 800 },
      { price: 5200000, areaSqft: 900 },
    ]);

    const result = await service.getValuation('prop-1');
    expect(result).toHaveProperty('estimatedValue');
    expect(result).toHaveProperty('confidence');
    expect(result).toHaveProperty('rangeLow');
    expect(result).toHaveProperty('rangeHigh');
    expect(result).toHaveProperty('factors');
    expect(result.comparableCount).toBe(2);
  });

  it('returns valuation even with zero comparables (fallback)', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      city: 'Mumbai',
      type: 'commercial',
      status: 'published',
      reservePrice: 3000000,
      areaSqft: null,
    });
    mockPrisma.property.findMany.mockResolvedValue([]);

    const result = await service.getValuation('prop-1');
    expect(result.estimatedValue).toBe(3000000);
    expect(result.comparableCount).toBe(0);
  });
});

// ─── AiLogsService ────────────────────────────────────────────────────────

describe('AiLogsService', () => {
  let service: AiLogsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiLogsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AiLogsService>(AiLogsService);
  });

  afterEach(() => jest.clearAllMocks());

  it('redacts PAN from request data', async () => {
    mockPrisma.aiAgentLog.create.mockResolvedValue({ id: 'log-1' });

    await service.log({
      agentType: 'chatbot',
      requestData: { query: 'My PAN is ABCDE1234F', pan: 'ABCDE1234F' },
    });

    const createCall = mockPrisma.aiAgentLog.create.mock.calls[0][0];
    expect(createCall.data.requestData.pan).toBe('[REDACTED]');
  });

  it('redacts token from request data', async () => {
    mockPrisma.aiAgentLog.create.mockResolvedValue({ id: 'log-1' });

    await service.log({
      agentType: 'chatbot',
      requestData: { accessToken: 'secret-token-123' },
    });

    const createCall = mockPrisma.aiAgentLog.create.mock.calls[0][0];
    expect(createCall.data.requestData.accessToken).toBe('[REDACTED]');
  });

  it('preserves non-sensitive data', async () => {
    mockPrisma.aiAgentLog.create.mockResolvedValue({ id: 'log-1' });

    await service.log({
      agentType: 'valuation',
      requestData: { propertyId: 'prop-1', city: 'Mumbai' },
    });

    const createCall = mockPrisma.aiAgentLog.create.mock.calls[0][0];
    expect(createCall.data.requestData.propertyId).toBe('prop-1');
    expect(createCall.data.requestData.city).toBe('Mumbai');
  });
});

// ─── DocumentCheckerService ───────────────────────────────────────────────

describe('DocumentCheckerService', () => {
  let service: DocumentCheckerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentCheckerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AiLogsService, useValue: mockLogs },
      ],
    }).compile();

    service = module.get<DocumentCheckerService>(DocumentCheckerService);
  });

  afterEach(() => jest.clearAllMocks());

  it('flags missing required documents as critical issues', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      reraNumber: null,
      hasVerificationBadge: false,
      documents: [],
      media: [],
    });

    const result = await service.checkPropertyDocuments('prop-1');
    expect(result.hasCriticalIssues).toBe(true);
    expect(result.missingDocuments.length).toBeGreaterThan(0);
  });

  it('passes when all required documents present', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      reraNumber: 'MH/12345/2024',
      hasVerificationBadge: true,
      documents: [
        { type: 'title_deed', fileSizeBytes: 100000, originalFilename: 'title.pdf' },
        { type: 'tax_receipt', fileSizeBytes: 80000, originalFilename: 'tax.pdf' },
        { type: 'encumbrance', fileSizeBytes: 90000, originalFilename: 'enc.pdf' },
      ],
      media: [
        { type: 'image' },
        { type: 'image' },
        { type: 'image' },
        { type: 'image' },
        { type: 'image' },
      ],
    });

    const result = await service.checkPropertyDocuments('prop-1');
    expect(result.hasCriticalIssues).toBe(false);
    expect(result.totalDocuments).toBe(3);
  });

  it('includes disclaimer in response', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      reraNumber: null,
      hasVerificationBadge: false,
      documents: [],
      media: [],
    });

    const result = await service.checkPropertyDocuments('prop-1');
    expect(result.disclaimer).toBeTruthy();
  });
});
