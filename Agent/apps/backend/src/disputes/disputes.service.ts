import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DisputesService {
  constructor(private prisma: PrismaService) {}

  async createDispute(userId: string, data: {
    type: string; auctionId?: string; description: string; evidenceUrls?: string[];
    requestedResolution?: string; againstUserId?: string;
  }) {
    // Generate ticket number
    const count = await this.prisma.dispute.count();
    const ticketNumber = `DSP-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const dispute = await this.prisma.dispute.create({
      data: {
        ticketNumber,
        type: data.type,
        raisedBy: userId,
        againstUserId: data.againstUserId,
        auctionId: data.auctionId,
        description: data.description,
        evidenceUrls: data.evidenceUrls || [],
        requestedResolution: data.requestedResolution,
        status: 'open',
      },
    });

    return { disputeId: dispute.id, status: 'open', ticketNumber: dispute.ticketNumber };
  }

  async getDisputes(userId: string, role: string, query: { status?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = {};

    // Buyer/seller see only their disputes; admin/support see all
    if (!['admin', 'super_admin', 'support'].includes(role)) {
      where.raisedBy = userId;
    }
    if (query.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.dispute.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, ticketNumber: true, type: true, status: true,
          description: true, createdAt: true, updatedAt: true,
          raiser: { select: { fullName: true } },
        },
      }),
      this.prisma.dispute.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async getDisputeDetail(disputeId: string, userId: string, role: string) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id: disputeId },
      include: {
        messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: { id: true, fullName: true } } } },
        raiser: { select: { id: true, fullName: true } },
        againstUser: { select: { id: true, fullName: true } },
        assignee: { select: { id: true, fullName: true } },
      },
    });
    if (!dispute) throw new NotFoundException('Dispute not found');
    if (!['admin', 'super_admin', 'support'].includes(role) && dispute.raisedBy !== userId) {
      throw new ForbiddenException('Access denied');
    }
    return dispute;
  }

  async updateDisputeStatus(disputeId: string, data: { status: string; assignedTo?: string; resolution?: { outcome: string; notes: string } }) {
    const dispute = await this.prisma.dispute.findUnique({ where: { id: disputeId } });
    if (!dispute) throw new NotFoundException('Dispute not found');

    const updateData: any = { status: data.status };
    if (data.assignedTo) updateData.assignedTo = data.assignedTo;
    if (data.resolution) {
      updateData.resolutionOutcome = data.resolution.outcome;
      updateData.resolutionNotes = data.resolution.notes;
      if (data.status === 'resolved') updateData.resolvedAt = new Date();
      if (data.status === 'closed') updateData.closedAt = new Date();
    }

    return this.prisma.dispute.update({ where: { id: disputeId }, data: updateData });
  }

  async sendMessage(disputeId: string, userId: string, role: string, data: { content: string; attachments?: string[] }) {
    // Verify access
    const dispute = await this.prisma.dispute.findUnique({ where: { id: disputeId } });
    if (!dispute) throw new NotFoundException('Dispute not found');
    if (!['admin', 'super_admin', 'support'].includes(role) && dispute.raisedBy !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return this.prisma.disputeMessage.create({
      data: {
        disputeId,
        senderId: userId,
        content: data.content,
        attachments: data.attachments || [],
      },
    });
  }
}
