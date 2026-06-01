import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiAgentType } from '@auction/types';

@Injectable()
export class AiLogsService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    agentType: AiAgentType;
    userId?: string;
    sessionId?: string;
    requestData: Record<string, any>;
    responseData?: Record<string, any>;
    modelUsed?: string;
    tokensUsed?: number;
    latencyMs?: number;
    confidenceScore?: number;
  }) {
    const redactedRequest = this.redactSensitiveFields(params.requestData);
    const redactedResponse = params.responseData
      ? this.redactSensitiveFields(params.responseData)
      : undefined;

    return this.prisma.aiAgentLog.create({
      data: {
        agentType: params.agentType,
        userId: params.userId,
        sessionId: params.sessionId,
        requestData: redactedRequest,
        responseData: redactedResponse,
        modelUsed: params.modelUsed,
        tokensUsed: params.tokensUsed,
        latencyMs: params.latencyMs,
        confidenceScore: params.confidenceScore,
      },
    });
  }

  private redactSensitiveFields(data: Record<string, any>): Record<string, any> {
    const sensitiveKeys = ['pan', 'aadhaar', 'otp', 'token', 'password', 'secret'];
    const redacted = { ...data };
    for (const key of Object.keys(redacted)) {
      if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
        redacted[key] = '[REDACTED]';
      } else if (typeof redacted[key] === 'object' && redacted[key] !== null) {
        redacted[key] = this.redactSensitiveFields(redacted[key]);
      }
    }
    return redacted;
  }

  async getLogs(params: {
    agentType?: AiAgentType;
    userId?: string;
    page?: number;
    limit?: number;
  }) {
    const { agentType, userId, page = 1, limit = 20 } = params;
    const where: any = {};
    if (agentType) where.agentType = agentType;
    if (userId) where.userId = userId;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.aiAgentLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.aiAgentLog.count({ where }),
    ]);

    return { data, total, page, limit };
  }
}
