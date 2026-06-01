import { Injectable, NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAuctionDto } from './dto/create-auction.dto';
import { RedisService } from '../common/redis/redis.service';
import { AuctionGateway } from './auction.gateway';
import { CertificatesService } from '../certificates/certificates.service';

@Injectable()
export class AuctionsService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private auctionGateway: AuctionGateway,
    private certificatesService: CertificatesService,
  ) {}

  async create(userId: string, dto: CreateAuctionDto) {
    const seller = await this.prisma.seller.findUnique({ where: { userId } });
    if (!seller) throw new ForbiddenException('User is not a seller');

    const property = await this.prisma.property.findUnique({
      where: { id: dto.propertyId },
      include: { seller: { select: { userId: true } } },
    });
    if (!property) throw new NotFoundException('Property not found');
    if (property.seller.userId !== userId) throw new ForbiddenException('You do not own this property');

    if (property.status !== 'verified') {
      throw new BadRequestException('Property must be verified before auction creation');
    }

    const existingActive = await this.prisma.auction.findFirst({
      where: {
        propertyId: dto.propertyId,
        status: { in: ['draft', 'scheduled', 'active', 'paused'] },
      },
    });
    if (existingActive) throw new ConflictException('Property already has an active auction');

    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);
    if (startTime >= endTime) throw new BadRequestException('startTime must be before endTime');
    if (dto.reservePrice <= 0) throw new BadRequestException('reservePrice must be > 0');
    if (dto.minBidIncrement <= 0) throw new BadRequestException('minBidIncrement must be > 0');

    const auction = await this.prisma.auction.create({
      data: {
        propertyId: dto.propertyId,
        sellerId: seller.id,
        status: startTime <= new Date() ? 'active' : 'scheduled',
        startTime,
        endTime,
        reservePrice: dto.reservePrice,
        minBidIncrement: dto.minBidIncrement,
        depositAmount: dto.depositAmount,
        autoExtendEnabled: dto.autoExtendEnabled ?? false,
        autoExtendDuration: dto.autoExtendDuration ?? 300,
        maxAutoExtensions: dto.maxAutoExtensions ?? 5,
        extensionCount: 0,
        termsAndConditions: dto.termsAndConditions,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entityType: 'auctions',
        entityId: auction.id,
        action: 'create',
        changes: { status: 'created', propertyId: dto.propertyId },
        performedBy: userId,
      },
    });

    return { auctionId: auction.id, status: auction.status, message: 'Auction created successfully' };
  }

  async findAll(query: { status?: string; city?: string; page?: number; limit?: number; sellerId?: string }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const where: any = {};

    if (query.status) where.status = query.status;
    if (query.sellerId) where.sellerId = query.sellerId;
    if (query.city) {
      where.property = { city: { contains: query.city, mode: 'insensitive' } };
    }

    const [data, total] = await Promise.all([
      this.prisma.auction.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          property: {
            select: { id: true, title: true, city: true, state: true, type: true, reservePrice: true },
          },
        },
      }),
      this.prisma.auction.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(auctionId: string) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        property: {
          include: {
            media: { where: { isPrimary: true }, take: 1 },
          },
        },
        winningBid: { select: { id: true, amount: true, buyerId: true } },
      },
    });
    if (!auction) throw new NotFoundException('Auction not found');
    return auction;
  }

  async cancel(auctionId: string, userId: string, reason: string) {
    const auction = await this.prisma.auction.findUnique({ where: { id: auctionId } });
    if (!auction) throw new NotFoundException('Auction not found');

    if (auction.status === 'ended') throw new BadRequestException('Auction already ended');
    if (auction.status === 'cancelled') throw new BadRequestException('Auction already cancelled');

    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    const isAdmin = user?.role?.name === 'admin' || user?.role?.name === 'super_admin';
    const seller = await this.prisma.seller.findUnique({ where: { userId } });

    if (auction.sellerId !== seller?.id && !isAdmin) {
      throw new ForbiddenException('Not authorized to cancel this auction');
    }

    if (auction.sellerId === seller?.id && !isAdmin && auction.status === 'active') {
      throw new ForbiddenException('Cannot cancel an active auction without admin approval');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.auction.update({
        where: { id: auctionId },
        data: { status: 'cancelled', cancelledBy: userId, cancellationReason: reason },
      });

      await tx.deposit.updateMany({
        where: { auctionId, status: 'held' },
        data: { status: 'refunded', refundedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          entityType: 'auctions',
          entityId: auctionId,
          action: 'cancel',
          changes: { from: auction.status, to: 'cancelled', reason },
          performedBy: userId,
        },
      });
    });

    this.auctionGateway.emitAuctionCancelled(auctionId, { reason });

    return { auctionId, status: 'cancelled', message: 'Auction cancelled' };
  }

  async endEarly(auctionId: string, userId: string, reason: string) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        bids: { where: { status: 'active' }, orderBy: { amount: 'desc' }, take: 1 },
        property: { select: { title: true } },
      },
    });
    if (!auction) throw new NotFoundException('Auction not found');
    if (auction.status !== 'active') throw new BadRequestException('Only active auctions can be ended early');

    const winningBid = auction.bids[0];
    let winnerId: string | null = null;
    let winningAmount: number | null = null;

    if (winningBid) {
      winnerId = winningBid.buyerId;
      winningAmount = winningBid.amount.toNumber();
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.auction.update({
        where: { id: auctionId },
        data: {
          status: 'ended',
          actualEndTime: new Date(),
          winnerId,
          winningBidId: winningBid?.id || null,
          winningBidAmount: winningAmount,
        },
      });

      if (winningBid) {
        await tx.bid.update({
          where: { id: winningBid.id },
          data: { status: 'won' },
        });
        await tx.bid.updateMany({
          where: { auctionId, status: 'active', id: { not: winningBid.id } },
          data: { status: 'lost' },
        });

        if (winnerId) {
          await tx.deposit.updateMany({
            where: { auctionId, buyerId: { not: winnerId } },
            data: { status: 'refunded', refundedAt: new Date() },
          });
        }

        await this.certificatesService.generateCertificate(tx, {
          auctionId,
          propertyTitle: auction.property.title,
          finalPrice: winningAmount || 0,
          winnerId,
          sellerId: auction.sellerId,
          totalBids: auction.totalBids + 1,
          latestBidLedgerHash: null,
        });
      }

      await tx.auditLog.create({
        data: {
          entityType: 'auctions',
          entityId: auctionId,
          action: 'end_early',
          changes: { reason, winnerId, winningAmount },
          performedBy: userId,
        },
      });
    });

    this.auctionGateway.emitAuctionEnded(auctionId, {
      winnerId: winnerId || undefined,
      winningBid: winningAmount || undefined,
      anonymizedLabel: winningBid ? 'Winner' : undefined,
    });

    return { auctionId, status: 'ended', winnerId, winningBid: winningAmount };
  }

  async listAdmin(query: { status?: string; page?: number; limit?: number }) {
    return this.findAll({ ...query, sellerId: undefined });
  }
}
