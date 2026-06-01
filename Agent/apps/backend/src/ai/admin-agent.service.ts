import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenaiService } from './openai.service';
import { AiLogsService } from './ai-logs.service';

@Injectable()
export class AdminAgentService {
  constructor(
    private prisma: PrismaService,
    private openai: OpenaiService,
    private aiLogs: AiLogsService,
  ) {}

  async getActions(params: { page?: number; limit?: number; status?: string }) {
    const { page = 1, limit = 20, status } = params;

    const where: any = {};
    if (status) where.status = status;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.aiAgentLog.findMany({
        where: { ...where, agentType: 'document_analysis' },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.aiAgentLog.count({ where: { ...where, agentType: 'document_analysis' } }),
    ]);

    return { data, total, page, limit };
  }

  async approveAction(actionId: string, adminId: string) {
    const action = await this.prisma.aiAgentLog.findUnique({
      where: { id: actionId },
    });
    if (!action) throw new Error('Action not found');

    await this.prisma.aiAgentLog.update({
      where: { id: actionId },
      data: { responseData: { ...(typeof action.responseData === 'object' ? action.responseData : {}), approvedBy: adminId, approvedAt: new Date().toISOString() } },
    });

    return { message: 'Action approved', actionId };
  }

  async rejectAction(actionId: string, notes: string, adminId: string) {
    const action = await this.prisma.aiAgentLog.findUnique({
      where: { id: actionId },
    });
    if (!action) throw new Error('Action not found');

    await this.prisma.aiAgentLog.update({
      where: { id: actionId },
      data: { responseData: { ...(typeof action.responseData === 'object' ? action.responseData : {}), rejectedBy: adminId, rejectNotes: notes, rejectedAt: new Date().toISOString() } },
    });

    return { message: 'Action rejected', actionId };
  }

  async getValuation(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) throw new Error('Property not found');

    const comparables = await this.prisma.property.findMany({
      where: {
        city: property.city,
        type: property.type,
        status: 'published',
        id: { not: propertyId },
      },
      select: { price: true, areaSqft: true },
      take: 10,
    });

    const compPrices = comparables.map((c) => Number(c.price));
    const avgPrice =
      compPrices.length > 0
        ? compPrices.reduce((a, b) => a + b, 0) / compPrices.length
        : Number(property.reservePrice);

    const stdDev = compPrices.length > 0
      ? Math.sqrt(compPrices.reduce((sum, p) => sum + Math.pow(p - avgPrice, 2), 0) / compPrices.length)
      : avgPrice * 0.1;

    const confidence = Math.min(compPrices.length / 10, 1);
    const rangeLow = Math.round(avgPrice - stdDev);
    const rangeHigh = Math.round(avgPrice + stdDev);

    this.aiLogs.log({
      agentType: 'valuation',
      requestData: { propertyId },
      responseData: { estimatedValue: Math.round(avgPrice), confidence, rangeLow, rangeHigh },
      confidenceScore: confidence,
    }).catch(() => {});

    return {
      estimatedValue: Math.round(avgPrice),
      confidence: Math.round(confidence * 100),
      rangeLow: Math.max(rangeLow, 0),
      rangeHigh,
      comparableCount: compPrices.length,
      factors: [
        `Based on ${compPrices.length} comparable ${property.type} properties in ${property.city}`,
        compPrices.length > 0 ? `Average comparable price: ₹${avgPrice.toLocaleString()}` : 'Using reserve price as baseline',
        property.areaSqft ? `Area: ${Number(property.areaSqft)} sq.ft` : 'Area considered',
      ],
    };
  }
}
