import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReraService {
  constructor(private prisma: PrismaService) {}

  async verifyReraNumber(reraNumber: string, state: string) {
    // Validate format: e.g., MH-12345-2024
    const pattern = /^[A-Z]{2,3}-\d{4,6}-\d{4}$/;
    if (!pattern.test(reraNumber)) throw new BadRequestException('Invalid RERA number format');

    // Mock verification — in production, call state RERA API
    const mockData = {
      valid: true,
      details: {
        projectName: 'Green Acres',
        promoterName: 'ABC Builders',
        status: 'registered',
        registrationDate: new Date('2024-01-01'),
        expiryDate: new Date('2027-01-01'),
        address: `${state} project location`,
      },
    };

    const record = await this.prisma.reraRecord.upsert({
      where: { reraNumber },
      update: { state, isVerified: true, verifiedAt: new Date(), verificationSource: 'api_manual' },
      create: {
        reraNumber,
        state,
        projectName: mockData.details.projectName,
        promoterName: mockData.details.promoterName,
        status: mockData.details.status,
        registrationDate: mockData.details.registrationDate,
        expiryDate: mockData.details.expiryDate,
        address: mockData.details.address,
        isVerified: true,
        verificationSource: 'api_manual',
      },
    });

    return { valid: true, details: { ...mockData.details, registrationDate: mockData.details.registrationDate.toISOString(), expiryDate: mockData.details.expiryDate.toISOString() } };
  }

  async getReraRecord(reraId: string) {
    const record = await this.prisma.reraRecord.findUnique({ where: { id: reraId } });
    if (!record) throw new NotFoundException('RERA record not found');
    return record;
  }
}
