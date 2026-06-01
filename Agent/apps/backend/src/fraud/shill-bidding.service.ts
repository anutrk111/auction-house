import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ShillBiddingService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async detectShillBidding(auctionId: string) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        bids: {
          orderBy: { createdAt: 'asc' },
          include: {
            buyer: {
              include: { user: { select: { id: true, createdAt: true } } },
            },
          },
        },
        seller: { include: { user: { select: { id: true } } } },
      },
    });

    if (!auction || auction.bids.length < 3) {
      return { shillDetected: false, alerts: [], auctionId };
    }

    const alerts: Array<{ type: string; severity: string; description: string; details: any }> = [];

    const incrementalPattern = this.detectIncrementalBidding(auction.bids);
    if (incrementalPattern) {
      alerts.push({
        type: 'incremental_bidding',
        severity: 'medium',
        description: 'Suspicious incremental bidding pattern — bids increase by near-identical increments',
        details: incrementalPattern,
      });
    }

    const velocityAlert = this.detectBidVelocity(auction.bids);
    if (velocityAlert) {
      alerts.push({
        type: 'rapid_escalation',
        severity: 'high',
        description: 'Rapid bid escalation detected in short time window',
        details: velocityAlert,
      });
    }

    const newAccountBids = this.detectNewAccountBidding(auction.bids);
    if (newAccountBids.length > 0) {
      alerts.push({
        type: 'new_account_bidding',
        severity: 'medium',
        description: 'Recently created accounts are bidding on this auction',
        details: newAccountBids,
      });
    }

    if (alerts.length > 0) {
      this.notifications.sendSystemNotification({
        userId: auction.seller.userId,
        title: `Shill bidding alert: ${alerts.length} pattern(s) detected`,
        body: `Suspicious bidding patterns detected in auction ${auctionId}. Admin review triggered.`,
        channel: 'in_app',
      }).catch(() => {});

      this.prisma.fraudEvent.create({
        data: {
          userId: auction.seller.userId,
          eventType: 'suspicious_bid',
          severity: alerts.some((a) => a.severity === 'high') ? 'high' : 'medium',
          scoreImpact: alerts.length * 15,
          details: { auctionId, alerts },
          source: 'automated',
          status: 'flagged',
        },
      }).catch(() => {});
    }

    return { shillDetected: alerts.length > 0, alerts, auctionId };
  }

  async getShillAlerts(params: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = params;
    const where = { eventType: 'suspicious_bid' };

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.fraudEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.fraudEvent.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async getShillDetail(auctionId: string) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
    });
    if (!auction) throw new Error('Auction not found');
    return this.detectShillBidding(auctionId);
  }

  private detectIncrementalBidding(bids: any[]): any | null {
    if (bids.length < 4) return null;

    const amounts = bids.map((b) => Number(b.amount));
    const diffs: number[] = [];
    for (let i = 1; i < amounts.length; i++) {
      diffs.push(amounts[i] - amounts[i - 1]);
    }

    const uniqueDiffs = new Set(diffs.map((d) => Math.round(d / 1000)));
    const bidderCount = new Set(bids.map((b) => b.buyerId)).size;

    if (uniqueDiffs.size <= 2 && bidderCount > 1 && diffs.length >= 3) {
      return {
        pattern: diffs,
        bidderCount,
        message: 'Bids increase by near-identical increments across multiple bidders',
      };
    }
    return null;
  }

  private detectBidVelocity(bids: any[]): any | null {
    if (bids.length < 5) return null;

    const recentBids = bids.slice(-10);
    let rapidCount = 0;

    for (let i = 1; i < recentBids.length; i++) {
      const diff =
        new Date(recentBids[i].createdAt).getTime() -
        new Date(recentBids[i - 1].createdAt).getTime();
      if (diff < 30000) rapidCount++;
    }

    if (rapidCount >= 3) {
      return {
        rapidBidsInWindow: rapidCount,
        totalBidsAnalyzed: recentBids.length,
        uniqueBidders: new Set(recentBids.map((b) => b.buyerId)).size,
      };
    }
    return null;
  }

  private detectNewAccountBidding(bids: any[]): any[] {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const seen = new Set<string>();
    const newAccounts: any[] = [];

    for (const bid of bids) {
      const userId = bid.buyer?.user?.id;
      const createdAt = bid.buyer?.user?.createdAt;
      if (!userId || !createdAt) continue;
      if (seen.has(userId)) continue;
      seen.add(userId);

      if (new Date(createdAt).getTime() > sevenDaysAgo) {
        newAccounts.push({
          buyerId: bid.buyerId,
          accountAgeHours: Math.floor(
            (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60),
          ),
          bidAmount: Number(bid.amount),
        });
      }
    }
    return newAccounts;
  }
}
