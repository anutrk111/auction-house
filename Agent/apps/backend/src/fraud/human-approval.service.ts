import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class HumanApprovalService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async createRequest(params: {
    action: string;
    entityType: string;
    entityId: string;
    reason: string;
    metadata: Record<string, any>;
    requestedBy: string;
  }) {
    const request = await this.prisma.auditLog.create({
      data: {
        entityType: `approval_${params.action}`,
        entityId: params.entityId,
        action: 'approval_requested',
        changes: {
          action: params.action,
          entityType: params.entityType,
          reason: params.reason,
          metadata: params.metadata,
          requestedBy: params.requestedBy,
        },
        performedBy: params.requestedBy,
        notes: params.reason,
      },
    });

    await this.notifications.sendSystemNotification({
      userId: params.requestedBy,
      title: `Approval Request Created: ${params.action}`,
      body: `${params.reason}`,
      channel: 'in_app',
    });

    return request;
  }

  async getPendingRequests(page = 1, limit = 20) {
    const where = {
      action: 'approval_requested' as const,
    };

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async approveRequest(requestId: string, notes: string, reviewerId: string) {
    const request = await this.prisma.auditLog.findUnique({
      where: { id: requestId },
    });

    if (!request) throw new Error('Approval request not found');

    await this.prisma.auditLog.update({
      where: { id: requestId },
      data: {
        action: 'approval_granted',
        notes: `${request.notes} | Approved by ${reviewerId}: ${notes}`,
        changes: { ...(request.changes as any), approvedBy: reviewerId, approvedAt: new Date().toISOString() },
      },
    });

    if (request.performedBy) {
      await this.notifications.sendSystemNotification({
        userId: request.performedBy,
        title: 'Approval Granted',
        body: `Your request has been approved: ${notes}`,
        channel: 'in_app',
      });
    }

    return { message: 'Request approved', requestId };
  }

  async rejectRequest(requestId: string, notes: string, reviewerId: string) {
    const request = await this.prisma.auditLog.findUnique({
      where: { id: requestId },
    });

    if (!request) throw new Error('Approval request not found');

    await this.prisma.auditLog.update({
      where: { id: requestId },
      data: {
        action: 'approval_rejected',
        notes: `${request.notes} | Rejected by ${reviewerId}: ${notes}`,
        changes: { ...(request.changes as any), rejectedBy: reviewerId, rejectedAt: new Date().toISOString() },
      },
    });

    if (request.performedBy) {
      await this.notifications.sendSystemNotification({
        userId: request.performedBy,
        title: 'Approval Rejected',
        body: `Your request was rejected: ${notes}`,
        channel: 'in_app',
      });
    }

    return { message: 'Request rejected', requestId };
  }
}
