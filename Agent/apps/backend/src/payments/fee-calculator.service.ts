import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FeeCalculatorService {
  constructor(private prisma: PrismaService) {}

  async calculateFees(transactionAmount: number): Promise<{
    platformFee: number;
    gst: number;
    tds: number;
    netAmount: number;
  }> {
    const config = await this.prisma.systemConfig.findMany({
      where: { configKey: { in: ['platform_fee_percent', 'tds_threshold', 'gst_percent'] } },
    });

    const getConfigValue = (key: string, defaultValue: number): number => {
      const entry = config.find((c) => c.configKey === key);
      if (entry) return Number(entry.configValue);
      return defaultValue;
    };

    const platformFeePercent = getConfigValue('platform_fee_percent', 2.5);
    const tdsThreshold = getConfigValue('tds_threshold', 5000000);
    const gstPercent = getConfigValue('gst_percent', 18);

    const platformFee = Math.round((transactionAmount * platformFeePercent) / 100);
    const gst = Math.round((platformFee * gstPercent) / 100);
    const tds = transactionAmount > tdsThreshold ? Math.round((transactionAmount * 1) / 100) : 0;
    const netAmount = transactionAmount - platformFee - gst - tds;

    return { platformFee, gst, tds, netAmount };
  }
}
