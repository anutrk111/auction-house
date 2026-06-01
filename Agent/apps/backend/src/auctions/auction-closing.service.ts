import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuctionGateway } from './auction.gateway';
import { CertificatesService } from '../certificates/certificates.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class AuctionClosingService {
  private readonly logger = new Logger(AuctionClosingService.name);

  constructor(
    private prisma: PrismaService,
    private gateway: AuctionGateway,
    private certificatesService: CertificatesService,
    private notificationsService: NotificationsService,
  ) {}

  async closeAuction(auctionId: string) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        bids: {
          where: { status: { in: ['active', 'winning'] } },
          orderBy: { amount: 'desc' },
          take: 1,
        },
        property: { select: { title: true } },
      },
    });

    if (!auction || auction.status !== 'active') {
      this.logger.warn(`Auction ${auctionId} not active, skipping close`);
      return;
    }

    const winningBid = auction.bids[0];

    await this.prisma.$transaction(async (tx) => {
      const winnerId = winningBid?.buyerId || null;
      const winningAmount = winningBid ? winningBid.amount.toNumber() : null;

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
          where: { auctionId, status: { in: ['active', 'outbid'] }, id: { not: winningBid.id } },
          data: { status: 'lost' },
        });

        if (winnerId) {
          await tx.deposit.updateMany({
            where: { auctionId, buyerId: { not: winnerId } },
            data: { status: 'refunded', refundedAt: new Date() },
          });
        }

        if (winnerId) {
          const deposit = await tx.deposit.findFirst({
            where: { auctionId, buyerId: winnerId },
          });
          if (deposit) {
            await tx.deposit.update({
              where: { id: deposit.id },
              data: { status: 'held' },
            });
          }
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
          action: 'close',
          changes: { status: 'ended', winnerId, winningAmount },
          performedBy: 'system',
        },
      });
    });

    this.gateway.emitAuctionEnded(auctionId, {
      winnerId: winningBid?.buyerId,
      winningBid: winningBid?.amount.toNumber(),
      anonymizedLabel: winningBid ? 'Winner' : undefined,
    });

    if (winningBid) {
      await this.notificationsService.createNotification({
        userId: winningBid.buyerId,
        type: 'won',
        title: 'You won the auction!',
        body: `Congratulations! You won the auction for ${auction.property.title}`,
        data: { auctionId },
      });
    }

    this.logger.log(`Auction ${auctionId} closed, winner: ${winningBid?.buyerId || 'none'}`);
  }

  async processExpiredAuctions() {
    const expired = await this.prisma.auction.findMany({
      where: {
        status: 'active',
        endTime: { lte: new Date() },
      },
      take: 50,
    });

    this.logger.log(`Processing ${expired.length} expired auctions`);

    for (const auction of expired) {
      try {
        await this.closeAuction(auction.id);
      } catch (err) {
        this.logger.error(`Failed to close auction ${auction.id}: ${err.message}`);
      }
    }
  }
}
