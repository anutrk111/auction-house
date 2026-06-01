import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class FraudScoringService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async calculateScore(userId: string): Promise<{ score: number; riskLevel: string; factors: Record<string, number> }> {
    const [recentBids, user, existingScore, fraudEvents] = await Promise.all([
      this.prisma.bid.findMany({
        where: { buyer: { userId } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.fraudScore.findUnique({ where: { userId } }),
      this.prisma.fraudEvent.findMany({
        where: { userId, status: { in: ['flagged', 'investigating'] } },
      }),
    ]);

    const deviceCount = existingScore?.deviceCount ?? 1;
    const ipCount = existingScore?.ipCount ?? 1;
    const bidVelocity = this.calculateBidVelocity(recentBids);
    const kycConfidence = existingScore?.kycConfidence ?? 100;
    const recentFlagCount = fraudEvents.length;
    const accountAgeDays = user
      ? Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24))
      : 365;

    const factors: Record<string, number> = {
      deviceCount,
      ipCount,
      bidVelocity,
      kycConfidence,
      recentFlagCount,
      accountAgeDays,
    };

    const score = this.computeOverallScore(factors);
    const riskLevel = this.scoreToRiskLevel(score);

    await this.prisma.fraudScore.upsert({
      where: { userId },
      update: {
        overallScore: score,
        riskLevel,
        factors,
        deviceCount,
        ipCount,
        bidVelocity,
        kycConfidence,
        lastEvaluatedAt: new Date(),
        nextEvaluationAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      create: {
        userId,
        overallScore: score,
        riskLevel,
        factors,
        deviceCount,
        ipCount,
        bidVelocity,
        kycConfidence,
        lastEvaluatedAt: new Date(),
        nextEvaluationAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    if (riskLevel === 'high' || riskLevel === 'critical') {
      this.notifications.sendSystemNotification({
        userId,
        title: `Account Risk Alert: ${riskLevel.toUpperCase()}`,
        body: 'Our system has detected unusual activity on your account. Please contact support if this was not you.',
        channel: 'in_app',
      }).catch(() => {});

      await this.createFraudEvent(userId, score, riskLevel, factors);
    }

    return { score, riskLevel, factors };
  }

  async getScore(userId: string) {
    return this.prisma.fraudScore.findUnique({ where: { userId } });
  }

  async getScores(params: { page?: number; limit?: number; riskLevel?: string }) {
    const { page = 1, limit = 20, riskLevel } = params;
    const where: any = {};
    if (riskLevel) where.riskLevel = riskLevel;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.fraudScore.findMany({
        where,
        include: { user: { select: { id: true, email: true, fullName: true, roleId: true } } },
        orderBy: { overallScore: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.fraudScore.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  private calculateBidVelocity(bids: any[]): number {
    if (bids.length < 3) return 0;

    let rapidCount = 0;
    for (let i = 1; i < bids.length; i++) {
      const diff =
        new Date(bids[i - 1].createdAt).getTime() -
        new Date(bids[i].createdAt).getTime();
      if (diff < 60000) rapidCount++;
    }
    return rapidCount;
  }

  private computeOverallScore(factors: Record<string, number>): number {
    let score = 0;
    score += Math.min(factors.deviceCount * 10, 20);
    score += Math.min(factors.ipCount * 10, 20);
    score += Math.min(factors.bidVelocity * 15, 30);
    score += (100 - factors.kycConfidence) * 0.5;
    score += Math.min(factors.recentFlagCount * 20, 50);
    if (factors.accountAgeDays < 7) score += 20;
    else if (factors.accountAgeDays < 30) score += 10;
    return Math.min(Math.round(score), 100);
  }

  private scoreToRiskLevel(score: number): string {
    if (score >= 75) return 'critical';
    if (score >= 50) return 'high';
    if (score >= 25) return 'medium';
    return 'low';
  }

  private async createFraudEvent(
    userId: string,
    score: number,
    riskLevel: string,
    factors: Record<string, number>,
  ) {
    const eventType = factors.bidVelocity > 3 ? 'rapid_bidding' : 'unusual_payment';
    await this.prisma.fraudEvent.create({
      data: {
        userId,
        eventType,
        severity: riskLevel,
        scoreImpact: score,
        details: { factors, triggeredBy: 'automated_scoring' },
        source: 'automated',
        status: 'flagged',
      },
    });
  }
}
