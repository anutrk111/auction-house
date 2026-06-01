import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { encrypt, hash as hashValue, last4 } from './kyc-encryption.util';

@Injectable()
export class KycService {
  constructor(private prisma: PrismaService) {}

  async submitKyc(userId: string, data: {
    fullName: string;
    panNumber?: string;
    aadhaarNumber?: string;
    panDocumentUrl?: string;
    aadhaarFrontUrl?: string;
    aadhaarBackUrl?: string;
    addressProofUrl?: string;
    consentDpdp: boolean;
  }) {
    if (data.consentDpdp !== true) {
      throw new BadRequestException('DPDP consent is required to process KYC');
    }
    const existing = await this.prisma.kycRecord.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('KYC already submitted');

    const kycData: any = {
      userId,
      fullName: data.fullName,
      panDocumentUrl: data.panDocumentUrl,
      aadhaarFrontUrl: data.aadhaarFrontUrl,
      aadhaarBackUrl: data.aadhaarBackUrl,
      addressProofUrl: data.addressProofUrl,
      consentDpdp: data.consentDpdp,
      consentRecordedAt: new Date(),
    };

    // Encrypt PAN
    if (data.panNumber) {
      kycData.panEncrypted = encrypt(data.panNumber);
      kycData.panHash = hashValue(data.panNumber);
      kycData.panLast4 = last4(data.panNumber);
    }

    // Encrypt Aadhaar
    if (data.aadhaarNumber) {
      kycData.aadhaarEncrypted = encrypt(data.aadhaarNumber);
      kycData.aadhaarHash = hashValue(data.aadhaarNumber);
      kycData.aadhaarLast4 = last4(data.aadhaarNumber);
    }

    const kyc = await this.prisma.kycRecord.create({ data: kycData });

    // Update user's kyc_id and status
    await this.prisma.user.update({
      where: { id: userId },
      data: { kycId: kyc.id, kycStatus: 'pending' },
    });

    // Record DPDP consent
    await this.prisma.consentRecord.create({
      data: {
        userId,
        consentType: 'kyc_storage',
        granted: data.consentDpdp,
      },
    });

    return { kycId: kyc.id, status: 'pending', message: 'KYC submitted for verification' };
  }

  async getKycStatus(userId: string) {
    const kyc = await this.prisma.kycRecord.findUnique({ where: { userId } });
    if (!kyc) return { kycId: null, status: 'not_submitted' };

    return {
      kycId: kyc.id,
      status: kyc.status,
      panLast4: kyc.panLast4,
      panVerified: kyc.panVerified,
      aadhaarLast4: kyc.aadhaarLast4,
      aadhaarVerified: kyc.aadhaarVerified,
      rejectionReason: kyc.rejectionReason,
      submittedAt: kyc.submittedAt,
      verifiedAt: kyc.verifiedAt,
    };
  }

  async getKycDetail(kycId: string) {
    const kyc = await this.prisma.kycRecord.findUnique({
      where: { id: kycId },
      include: { user: { select: { id: true, email: true, fullName: true } } },
    });
    if (!kyc) throw new NotFoundException('KYC not found');

    // Return only masked values - never raw encrypted data
    return {
      kycId: kyc.id,
      userId: kyc.userId,
      fullName: kyc.fullName,
      panLast4: kyc.panLast4,
      panVerified: kyc.panVerified,
      panVerificationData: kyc.panVerificationData,
      aadhaarLast4: kyc.aadhaarLast4,
      aadhaarVerified: kyc.aadhaarVerified,
      panDocumentUrl: kyc.panDocumentUrl,
      aadhaarFrontUrl: kyc.aadhaarFrontUrl,
      aadhaarBackUrl: kyc.aadhaarBackUrl,
      addressProofUrl: kyc.addressProofUrl,
      status: kyc.status,
      rejectionReason: kyc.rejectionReason,
      submittedAt: kyc.submittedAt,
      verifiedAt: kyc.verifiedAt,
    };
  }

  async listKycSubmissions(query: { status?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = {};
    if (query.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.kycRecord.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true,
          userId: true,
          fullName: true,
          panLast4: true,
          status: true,
          submittedAt: true,
          user: { select: { email: true } },
        },
      }),
      this.prisma.kycRecord.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async verifyKyc(kycId: string, action: string, rejectionReason: string | undefined, verifiedBy: string) {
    const kyc = await this.prisma.kycRecord.findUnique({ where: { id: kycId } });
    if (!kyc) throw new NotFoundException('KYC not found');
    if (kyc.status !== 'pending') throw new BadRequestException('KYC already processed');

    const status = action === 'approve' ? 'verified' : 'rejected';

    await this.prisma.kycRecord.update({
      where: { id: kycId },
      data: {
        status,
        rejectionReason: action === 'reject' ? rejectionReason : null,
        verifiedBy,
        verifiedAt: new Date(),
      },
    });

    // Update user KYC status
    await this.prisma.user.update({
      where: { id: kyc.userId },
      data: { kycStatus: status === 'verified' ? 'verified' : 'rejected' },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        entityType: 'kyc',
        entityId: kycId,
        action: status === 'verified' ? 'verify' : 'reject',
        changes: { action, rejectionReason: action === 'reject' ? rejectionReason : null },
        performedBy: verifiedBy,
      },
    });

    return { kycId, status };
  }
}
