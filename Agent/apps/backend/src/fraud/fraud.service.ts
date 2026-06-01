import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FraudScoringService } from './fraud-scoring.service';
import { ShillBiddingService } from './shill-bidding.service';
import { HumanApprovalService } from './human-approval.service';

@Injectable()
export class FraudService {
  constructor(
    private prisma: PrismaService,
    private scoring: FraudScoringService,
    private shillBidding: ShillBiddingService,
    private humanApproval: HumanApprovalService,
  ) {}

  get scoringService() { return this.scoring; }
  get shillBiddingService() { return this.shillBidding; }
  get approvalService() { return this.humanApproval; }

  async getEvents(params: { page?: number; limit?: number; status?: string; severity?: string; eventType?: string }) {
    const { page = 1, limit = 20, status, severity, eventType } = params;
    const where: any = {};
    if (status) where.status = status;
    if (severity) where.severity = severity;
    if (eventType) where.eventType = eventType;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.fraudEvent.findMany({
        where,
        include: { user: { select: { id: true, email: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.fraudEvent.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async getEvent(id: string) {
    const event = await this.prisma.fraudEvent.findUnique({
      where: { id },
      include: { user: { select: { id: true, email: true, fullName: true, role: { select: { name: true } } } } },
    });
    return event;
  }

  async updateEvent(id: string, data: { status?: string; resolutionAction?: string; resolutionNotes?: string }, adminId: string) {
    const event = await this.prisma.fraudEvent.findUnique({ where: { id } });
    if (!event) throw new Error('Fraud event not found');

    const updateData: any = { ...data };
    if (data.status === 'resolved' || data.status === 'dismissed') {
      updateData.resolvedBy = adminId;
      updateData.resolvedAt = new Date();
    }

    const updated = await this.prisma.fraudEvent.update({
      where: { id },
      data: updateData,
    });

    if (data.status === 'resolved' || data.status === 'dismissed') {
      await this.scoring.calculateScore(event.userId);
    }

    return updated;
  }

  async flagUser(userId: string, reason: string, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    const event = await this.prisma.fraudEvent.create({
      data: {
        userId,
        eventType: 'multiple_accounts',
        severity: 'high',
        scoreImpact: 30,
        details: { reason, flaggedBy: adminId },
        source: 'admin',
        status: 'flagged',
      },
    });

    await this.scoring.calculateScore(userId);

    return event;
  }
}
