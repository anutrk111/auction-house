import { Test, TestingModule } from '@nestjs/testing';
import { PropertiesService } from './properties.service';
import { PrismaService } from '../prisma/prisma.service';

describe('PropertiesService', () => {
  let service: PropertiesService;
  let prisma: PrismaService;

  const mockPrisma = {
    property: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    seller: {
      findUnique: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<PropertiesService>(PropertiesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('listProperties', () => {
    it('should return paginated properties', async () => {
      mockPrisma.property.findMany.mockResolvedValue([{ id: '1', title: 'Test', city: 'Mumbai', media: [], auctions: [] }]);
      mockPrisma.property.count.mockResolvedValue(1);
      const result = await service.listProperties({ page: 1, limit: 20 });
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('getPropertyDetail', () => {
    it('should return a property', async () => {
      mockPrisma.property.findUnique.mockResolvedValue({ id: '1', title: 'Test Property', seller: { userId: 'seller-1', user: { fullName: 'Seller' } } });
      const result = await service.getPropertyDetail('1');
      expect(result.id).toBe('1');
      expect(result.title).toBe('Test Property');
    });

    it('should throw if property not found', async () => {
      mockPrisma.property.findUnique.mockResolvedValue(null);
      await expect(service.getPropertyDetail('invalid')).rejects.toThrow('Property not found');
    });
  });

  describe('createProperty', () => {
    it('should create a property', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({ id: 'seller-1', userId: 'user-1' });
      mockPrisma.property.create.mockResolvedValue({ id: 'new-prop' });
      const dto = { title: 'New Property', type: 'residential', address: 'addr', city: 'Mumbai', state: 'MH', pincode: '400001', price: 1000000, reservePrice: 1000000 };
      const result = await service.createProperty('user-1', dto);
      expect(result.propertyId).toBe('new-prop');
    });

    it('should throw if user is not a seller', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue(null);
      const dto = { title: 'Test', type: 'residential', address: 'addr', city: 'Mumbai', state: 'MH', pincode: '400001', price: 1000000, reservePrice: 1000000 };
      await expect(service.createProperty('user-1', dto)).rejects.toThrow('User is not a seller');
    });
  });
});
