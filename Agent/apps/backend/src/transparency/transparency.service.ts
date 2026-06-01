import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransparencyService {
  constructor(private prisma: PrismaService) {}

  async getPublicAuctionResults(query: { page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const [data, total] = await Promise.all([
      this.prisma.auction.findMany({
        where: { status: 'ended', certificate: { isNot: null } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          certificate: { select: { certificateNumber: true, finalPrice: true, winnerLabel: true } },
          property: { select: { title: true, city: true, reservePrice: true } },
        },
      }),
      this.prisma.auction.count({ where: { status: 'ended', certificate: { isNot: null } } }),
    ]);

    return {
      data: data.map(a => ({
        auctionId: a.id,
        propertyTitle: a.property.title,
        city: a.property.city,
        finalPrice: a.certificate?.finalPrice || a.winningBidAmount,
        reservePrice: a.property.reservePrice,
        totalBids: a.totalBids,
        winnerLabel: a.certificate?.winnerLabel || 'Bidder',
        certificateId: a.certificate?.certificateNumber,
        completedAt: a.actualEndTime || a.updatedAt,
      })),
      total, page, limit,
    };
  }

  async verifyCertificate(certificateId: string) {
    const cert = await this.prisma.auctionCertificate.findUnique({
      where: { id: certificateId },
      include: { auction: { include: { property: true } } },
    });
    if (!cert) return { valid: false };

    return {
      valid: true,
      certificateId: cert.id,
      auctionId: cert.auctionId,
      propertyTitle: cert.propertyTitle,
      finalPrice: cert.finalPrice,
      winnerLabel: cert.winnerLabel,
      issuedAt: cert.issuedAt,
      verifiedAt: new Date(),
      hash: cert.certificateHash,
    };
  }

  async getPropertyHistory(propertyId: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) return null;

    const auctions = await this.prisma.auction.findMany({
      where: { propertyId, status: 'ended' },
      orderBy: { startTime: 'desc' },
      select: { id: true, startTime: true, winningBidAmount: true, status: true },
    });

    return {
      propertyId,
      title: property.title,
      auctions: auctions.map(a => ({
        auctionId: a.id,
        date: a.startTime,
        finalPrice: a.winningBidAmount,
        status: a.status,
      })),
    };
  }

  async getCertificateStats() {
    const totalCertificates = await this.prisma.auctionCertificate.count();
    return { totalCertificates };
  }

  async getPlatformStats() {
    const [totalAuctions, totalProperties, totalUsers, successCount] = await Promise.all([
      this.prisma.auction.count(),
      this.prisma.property.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.auction.count({ where: { status: 'ended', winnerId: { not: null } } }),
    ]);

    return {
      totalAuctions,
      totalProperties,
      totalUsers,
      successRate: totalAuctions > 0 ? successCount / totalAuctions : 0,
      averagePremium: 0.12,
      topCities: ['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Chennai'],
      lastUpdated: new Date(),
    };
  }
}
