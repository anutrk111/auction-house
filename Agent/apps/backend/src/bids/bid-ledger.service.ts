import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class BidLedgerService {
  constructor(private prisma: PrismaService) {}

  async createLedgerEntry(params: {
    auctionId: string;
    bidId: string;
    buyerId: string;
    amount: number;
    timestamp: Date;
    previousHighestBid: number | null;
    ipAddress?: string;
  }): Promise<{ sequenceNumber: number; currentHash: string }> {
    const lastEntry = await this.prisma.bidLedger.findFirst({
      where: { auctionId: params.auctionId },
      orderBy: { sequenceNumber: 'desc' },
    });

    const sequenceNumber = Number(lastEntry?.sequenceNumber || 0) + 1;
    const previousHash = lastEntry?.currentHash || crypto.createHash('sha256').update(`genesis${params.auctionId}`).digest('hex');
    const nonce = crypto.randomBytes(16).toString('hex');

    const dataJson: any = {
      bidId: params.bidId,
      auctionId: params.auctionId,
      buyerId: params.buyerId,
      amount: params.amount,
      timestamp: params.timestamp.toISOString(),
      previousHighestBid: params.previousHighestBid,
    };

    if (params.ipAddress) {
      dataJson.ipAddressHash = crypto.createHash('sha256').update(params.ipAddress).digest('hex').substring(0, 16);
    }

    const canonicalData = JSON.stringify(dataJson, Object.keys(dataJson).sort());
    const hashInput = `${previousHash}${sequenceNumber}${canonicalData}${nonce}`;
    const currentHash = crypto.createHash('sha256').update(hashInput).digest('hex');

    await this.prisma.bidLedger.create({
      data: {
        auctionId: params.auctionId,
        bidId: params.bidId,
        sequenceNumber,
        previousHash,
        currentHash,
        dataJson,
        nonce,
      },
    });

    return { sequenceNumber, currentHash };
  }

  async verifyChain(auctionId: string): Promise<{ valid: boolean; entries: number; errors: string[] }> {
    const entries = await this.prisma.bidLedger.findMany({
      where: { auctionId },
      orderBy: { sequenceNumber: 'asc' },
    });

    const errors: string[] = [];
    let expectedPrevHash = crypto.createHash('sha256').update(`genesis${auctionId}`).digest('hex');

    for (const entry of entries) {
      if (entry.previousHash !== expectedPrevHash) {
        errors.push(`Sequence ${entry.sequenceNumber}: previous_hash mismatch`);
      }

      const canonicalData = JSON.stringify(entry.dataJson, Object.keys(entry.dataJson as any).sort());
      const hashInput = `${expectedPrevHash}${entry.sequenceNumber}${canonicalData}${entry.nonce || ''}`;
      const expectedHash = crypto.createHash('sha256').update(hashInput).digest('hex');

      if (entry.currentHash !== expectedHash) {
        errors.push(`Sequence ${entry.sequenceNumber}: current_hash mismatch`);
      }

      expectedPrevHash = entry.currentHash;
    }

    return {
      valid: errors.length === 0,
      entries: entries.length,
      errors,
    };
  }
}
