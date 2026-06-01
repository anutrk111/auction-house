import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [
      totalUsers, totalProperties, activeAuctions, pendingKyc, pendingVerifications,
      openDisputes, revenueData,
    ] = await Promise.all([
      this.prisma.user.count({ where: { isActive: true } }),
      this.prisma.property.count({ where: { deletedAt: null } }),
      this.prisma.auction.count({ where: { status: 'active' } }),
      this.prisma.kycRecord.count({ where: { status: 'pending' } }),
      this.prisma.propertyVerification.count({ where: { status: 'pending' } }),
      this.prisma.dispute.count({ where: { status: { in: ['open', 'investigation'] } } }),
      this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'captured' } }),
    ]);

    return {
      totalUsers,
      totalProperties,
      activeAuctions,
      pendingKyc,
      pendingVerifications: pendingVerifications,
      openDisputes,
      revenueThisMonth: revenueData._sum.amount || 0,
    };
  }

  async getAuditLogs(query: { entity?: string; action?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = {};
    if (query.entity) where.entityType = query.entity;
    if (query.action) where.action = query.action;

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { performer: { select: { id: true, fullName: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async getConfig() {
    const configs = await this.prisma.systemConfig.findMany();
    const map: any = {};
    for (const c of configs) map[c.configKey] = c.configValue;
    return map;
  }

  async updateConfig(configKey: string, configValue: any, updatedBy: string) {
    return this.prisma.systemConfig.upsert({
      where: { configKey },
      update: { configValue, updatedBy },
      create: { configKey, configValue, updatedBy },
    });
  }
}
