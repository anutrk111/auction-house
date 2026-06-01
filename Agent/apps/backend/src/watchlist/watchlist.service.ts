import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WatchlistService {
  constructor(private prisma: PrismaService) {}

  async getWatchlists(userId: string, query: { page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const buyer = await this.prisma.buyer.findUnique({ where: { userId } });
    if (!buyer) throw new NotFoundException('Buyer profile not found');

    const [data, total] = await Promise.all([
      this.prisma.watchlist.findMany({
        where: { buyerId: buyer.id },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          property: { select: { id: true, title: true, price: true, city: true } },
          auction: { select: { id: true, currentHighestBid: true, status: true } },
        },
      }),
      this.prisma.watchlist.count({ where: { buyerId: buyer.id } }),
    ]);

    return {
      data: data.map(w => ({
        watchlistId: w.id,
        propertyId: w.propertyId,
        auctionId: w.auctionId,
        propertyTitle: w.property?.title,
        notifyOnBid: w.notifyOnBid,
        notifyOnPriceDrop: w.notifyOnPriceDrop,
        createdAt: w.createdAt,
        currentHighestBid: w.auction?.currentHighestBid,
      })),
      total, page, limit,
    };
  }

  async addToWatchlist(userId: string, data: { propertyId?: string; auctionId?: string; notifyOnBid?: boolean; notifyOnPriceDrop?: boolean }) {
    const buyer = await this.prisma.buyer.findUnique({ where: { userId } });
    if (!buyer) throw new NotFoundException('Buyer profile not found');

    const existing = await this.prisma.watchlist.findFirst({
      where: { buyerId: buyer.id, propertyId: data.propertyId || undefined },
    });
    if (existing) throw new ConflictException('Already in watchlist');

    const watchlist = await this.prisma.watchlist.create({
      data: {
        buyerId: buyer.id,
        propertyId: data.propertyId,
        auctionId: data.auctionId,
        notifyOnBid: data.notifyOnBid ?? true,
        notifyOnPriceDrop: data.notifyOnPriceDrop ?? true,
      },
    });

    return { watchlistId: watchlist.id, message: 'Added to watchlist' };
  }

  async removeFromWatchlist(userId: string, watchlistId: string) {
    const buyer = await this.prisma.buyer.findUnique({ where: { userId } });
    if (!buyer) throw new NotFoundException('Buyer profile not found');

    const entry = await this.prisma.watchlist.findFirst({
      where: { id: watchlistId, buyerId: buyer.id },
    });
    if (!entry) throw new NotFoundException('Watchlist entry not found');

    await this.prisma.watchlist.delete({ where: { id: watchlistId } });
    return { message: 'Removed from watchlist' };
  }
}
