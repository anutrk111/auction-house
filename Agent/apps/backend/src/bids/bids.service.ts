import { Injectable, NotFoundException, BadRequestException, ForbiddenException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { BidLedgerService } from './bid-ledger.service';
import { AuctionGateway } from '../auctions/auction.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { PlaceBidDto } from './dto/place-bid.dto';

@Injectable()
export class BidsService {
  private readonly logger = new Logger(BidsService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private bidLedgerService: BidLedgerService,
    private gateway: AuctionGateway,
    private notificationsService: NotificationsService,
  ) {}

  async place(userId: string, dto: PlaceBidDto) {
    const lockKey = `auction:lock:${dto.auctionId}`;
    const lockToken = this.redis.generateLockToken();
    const lockAcquired = await this.redis.acquireLock(lockKey, lockToken, 5);
    if (!lockAcquired) {
      throw new ConflictException('Auction is busy, please retry');
    }

    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { role: true, buyer: true },
      });
      if (!user) throw new NotFoundException('User not found');
      if (user.isSuspended) throw new ForbiddenException('Account suspended');
      if (user.kycStatus !== 'verified') throw new BadRequestException('KYC must be verified to bid');
      if (!user.buyer) throw new BadRequestException('Only buyers can place bids');

      const auction = await this.prisma.auction.findUnique({
        where: { id: dto.auctionId },
        include: {
          property: { select: { title: true } },
          seller: { select: { userId: true } },
        },
      });
      if (!auction) throw new NotFoundException('Auction not found');
      if (auction.status !== 'active') throw new BadRequestException('Auction is not active');
      if (auction.seller.userId === userId) throw new ForbiddenException('Seller cannot bid on own auction');
      if (user.role?.name === 'admin' || user.role?.name === 'super_admin') {
        throw new ForbiddenException('Admin cannot bid');
      }
      if (user.role?.name === 'support' || user.role?.name === 'investigator') {
        throw new ForbiddenException('Support and investigator roles cannot place bids');
      }

      const amount = dto.amount;
      const currentHighest = auction.currentHighestBid ? auction.currentHighestBid.toNumber() : 0;
      const minBid = currentHighest > 0 ? currentHighest + auction.minBidIncrement.toNumber() : auction.reservePrice.toNumber();
      if (amount < minBid) {
        throw new BadRequestException(`Bid must be at least ${minBid}`);
      }

      const deposit = await this.prisma.deposit.findFirst({
        where: { auctionId: dto.auctionId, buyerId: user.buyer!.id, status: 'held' },
      });
      if (!deposit && Number(auction.depositAmount || 0) > 0) {
        throw new BadRequestException('Deposit required before bidding');
      }

      const currentBidderId = auction.currentHighestBidderId;
      let result: any;

      await this.prisma.$transaction(async (tx) => {
        if (currentBidderId) {
          await tx.bid.updateMany({
            where: { auctionId: dto.auctionId, buyerId: currentBidderId, status: 'active' },
            data: { status: 'outbid' },
          });
        }

        const position = (auction.totalBids || 0) + 1;
        const bid = await tx.bid.create({
          data: {
            auctionId: dto.auctionId,
            buyerId: user.buyer!.id,
            amount,
            status: 'active',
            position,
            previousHighestBid: currentHighest > 0 ? currentHighest : null,
          },
        });

        await tx.auction.update({
          where: { id: dto.auctionId },
          data: {
            currentHighestBid: amount,
            currentHighestBidderId: user.buyer!.id,
            totalBids: { increment: 1 },
          },
        });

        const { currentHash } = await this.bidLedgerService.createLedgerEntry({
          auctionId: dto.auctionId,
          bidId: bid.id,
          buyerId: user.buyer!.id,
          amount,
          timestamp: new Date(),
          previousHighestBid: currentHighest > 0 ? currentHighest : null,
        });

        await tx.auditLog.create({
          data: {
            entityType: 'bids',
            entityId: bid.id,
            action: 'place',
            changes: { auctionId: dto.auctionId, amount, position, ledgerHash: currentHash },
            performedBy: userId,
          },
        });

        result = { bidId: bid.id, amount, status: 'active', position, currentHash };
      });

      let newEndTime: string | undefined;
      if (auction.autoExtendEnabled && auction.autoExtendDuration > 0) {
        const timeUntilEnd = auction.endTime.getTime() - Date.now();
        const thresholdMs = (auction.autoExtendDuration || 300) * 1000;
        if (timeUntilEnd > 0 && timeUntilEnd <= thresholdMs && (auction.extensionCount || 0) < (auction.maxAutoExtensions || 5)) {
          const extendedEnd = new Date(auction.endTime.getTime() + thresholdMs);
          await this.prisma.auction.update({
            where: { id: dto.auctionId },
            data: {
              endTime: extendedEnd,
              extensionCount: { increment: 1 },
            },
          });
          newEndTime = extendedEnd.toISOString();

          this.gateway.emitAuctionExtended(dto.auctionId, {
            newEndTime,
            extensionCount: (auction.extensionCount || 0) + 1,
            maxExtensions: auction.maxAutoExtensions || 5,
          });

          await this.prisma.auditLog.create({
            data: {
              entityType: 'auctions',
              entityId: dto.auctionId,
              action: 'auto-extend',
              changes: { newEndTime, extensionCount: (auction.extensionCount || 0) + 1 },
              performedBy: 'system',
            },
          });
        }
      }

      this.gateway.emitBidPlaced(dto.auctionId, {
        bidId: result.bidId,
        amount: result.amount,
        bidder: 'Bidder ' + (result.position || '?'),
        timestamp: new Date().toISOString(),
      });

      if (currentBidderId && currentBidderId !== user.buyer.id) {
        await this.notificationsService.createNotification({
          userId: currentBidderId,
          type: 'outbid',
          title: 'You\'ve been outbid!',
          body: `A new bid of ₹${amount.toLocaleString('en-IN')} was placed on ${auction.property.title}`,
          data: { auctionId: dto.auctionId, bidId: result.bidId },
        });
      }

      return { ...result, message: 'Bid placed successfully' };
    } finally {
      await this.redis.releaseLock(lockKey, lockToken);
    }
  }

  async getHistory(auctionId: string) {
    const auction = await this.prisma.auction.findUnique({ where: { id: auctionId } });
    if (!auction) throw new NotFoundException('Auction not found');

    const bids = await this.prisma.bid.findMany({
      where: { auctionId },
      orderBy: { amount: 'desc' },
      select: {
        id: true,
        amount: true,
        position: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      data: bids.map((b, i) => ({
        bidId: b.id,
        amount: b.amount.toNumber(),
        bidderLabel: `Bidder ${b.position || i + 1}`,
        bidderId: `anonymized-${b.id.substring(0, 8)}`,
        timestamp: b.createdAt.toISOString(),
        isWinning: b.status === 'won' || b.status === 'active',
      })),
      total: bids.length,
    };
  }

  async getMine(userId: string, query: { status?: string; page?: number; limit?: number }) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { buyer: true },
    });
    if (!user?.buyer) return { data: [], total: 0, page: 1, limit: 20 };

    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const where: any = { buyerId: user.buyer.id };
    if (query.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.bid.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          auction: {
            select: {
              property: { select: { title: true } },
              status: true,
            },
          },
        },
      }),
      this.prisma.bid.count({ where }),
    ]);

    return {
      data: data.map((b) => ({
        bidId: b.id,
        auctionId: b.auctionId,
        propertyTitle: b.auction.property.title,
        amount: b.amount.toNumber(),
        status: b.status,
        timestamp: b.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
    };
  }

  async getWinning(auctionId: string) {
    const bid = await this.prisma.bid.findFirst({
      where: { auctionId, status: 'won' },
      include: {
        auction: {
          select: {
            id: true,
            certificate: { select: { id: true } },
            winningBidAmount: true,
          },
        },
      },
    });

    if (!bid) {
      const auction = await this.prisma.auction.findUnique({ where: { id: auctionId } });
      if (!auction) throw new NotFoundException('Auction not found');
      return { winnerId: null, winningBid: null, bidId: null, certificateId: null };
    }

    return {
      winnerId: `anonymized-${bid.buyerId.substring(0, 8)}`,
      winningBid: bid.amount.toNumber(),
      bidId: bid.id,
      certificateId: bid.auction.certificate?.id || null,
    };
  }
}
