import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class CertificatesService {
  constructor(private prisma: PrismaService) {}

  async generateCertificate(
    tx: Prisma.TransactionClient,
    params: {
      auctionId: string;
      propertyTitle: string;
      finalPrice: number;
      winnerId: string | null;
      sellerId: string;
      totalBids: number;
      latestBidLedgerHash: string | null;
    },
  ) {
    const year = new Date().getFullYear();
    const count = await tx.auctionCertificate.count();
    const certificateNumber = `AC-${year}-${String(count + 1).padStart(5, '0')}`;

    const hashInput = `${params.auctionId}${params.propertyTitle}${params.finalPrice}${params.winnerId || 'none'}${params.totalBids}${params.latestBidLedgerHash || 'none'}${new Date().toISOString()}`;
    const certificateHash = crypto.createHash('sha256').update(hashInput).digest('hex');

    const certificate = await tx.auctionCertificate.create({
      data: {
        auctionId: params.auctionId,
        certificateNumber,
        propertyTitle: params.propertyTitle,
        finalPrice: params.finalPrice,
        winnerLabel: params.winnerId ? 'Verified Buyer' : 'No Winner',
        winnerId: params.winnerId,
        sellerLabel: 'Verified Seller',
        sellerId: 'system',
        certificateHash,
        isPublic: true,
        issuedAt: new Date(),
      },
    });

    await tx.auction.update({
      where: { id: params.auctionId },
      data: { certificate: { connect: { id: certificate.id } } },
    });

    await tx.auditLog.create({
      data: {
        entityType: 'auction_certificates',
        entityId: certificate.id,
        action: 'generate',
        changes: { auctionId: params.auctionId, certificateNumber },
        performedBy: 'system',
      },
    });

    return certificate;
  }

  async getByAuctionId(auctionId: string) {
    return this.prisma.auctionCertificate.findUnique({ where: { auctionId } });
  }

  async getById(certificateId: string) {
    const cert = await this.prisma.auctionCertificate.findUnique({
      where: { id: certificateId },
    });
    if (!cert) throw new NotFoundException('Certificate not found');
    return cert;
  }

  async getMine(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { buyer: true },
    });
    if (!user?.buyer) return { data: [], total: 0 };

    const certs = await this.prisma.auctionCertificate.findMany({
      where: { winnerId: user.buyer.id },
      orderBy: { issuedAt: 'desc' },
    });

    return {
      data: certs.map((c) => ({
        certificateId: c.id,
        certificateNumber: c.certificateNumber,
        auctionId: c.auctionId,
        propertyTitle: c.propertyTitle,
        finalPrice: c.finalPrice.toNumber(),
        issuedAt: c.issuedAt.toISOString(),
        certificateHash: c.certificateHash,
        isPublic: c.isPublic,
      })),
      total: certs.length,
    };
  }
}
