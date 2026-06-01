import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiLogsService } from './ai-logs.service';

export interface DocumentIssue {
  type: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
}

@Injectable()
export class DocumentCheckerService {
  private readonly REQUIRED_DOC_TYPES = ['title_deed', 'tax_receipt', 'encumbrance'];
  private readonly SMALL_FILE_THRESHOLD = 10 * 1024; // 10KB — likely placeholder/blurry

  constructor(
    private prisma: PrismaService,
    private aiLogs: AiLogsService,
  ) {}

  async checkPropertyDocuments(propertyId: string, userId?: string): Promise<{
    propertyId: string;
    totalDocuments: number;
    issues: DocumentIssue[];
    hasCriticalIssues: boolean;
    missingDocuments: string[];
    recommendedActions: string[];
    disclaimer: string;
  }> {
    const startTime = Date.now();

    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        documents: true,
        media: true,
      },
    });

    if (!property) throw new Error('Property not found');

    if (userId) {
      const seller = await this.prisma.seller.findUnique({ where: { userId } });
      if (!seller || property.sellerId !== seller.id) {
        throw new Error('You do not own this property');
      }
    }

    const issues: DocumentIssue[] = [];
    const uploadedTypes = property.documents.map((d) => d.type);

    // Check for missing required documents
    const missingDocuments: string[] = [];
    for (const required of this.REQUIRED_DOC_TYPES) {
      if (!uploadedTypes.includes(required)) {
        missingDocuments.push(required);
        issues.push({
          type: 'missing_document',
          severity: 'error',
          message: `Required document missing: ${this.formatDocType(required)}`,
        });
      }
    }

    // Check RERA
    if (!property.reraNumber) {
      issues.push({
        type: 'missing_rera',
        severity: 'warning',
        message: 'RERA registration number is not provided. This may reduce buyer confidence.',
      });
    } else if (!uploadedTypes.includes('rera_certificate')) {
      issues.push({
        type: 'missing_rera_certificate',
        severity: 'warning',
        message: 'RERA number is provided but no RERA certificate document is uploaded.',
      });
    }

    // Check for small/placeholder files
    for (const doc of property.documents) {
      if (doc.fileSizeBytes && Number(doc.fileSizeBytes) < this.SMALL_FILE_THRESHOLD) {
        issues.push({
          type: 'small_file',
          severity: 'warning',
          message: `Document "${doc.originalFilename ?? doc.type}" appears too small (${Number(doc.fileSizeBytes)} bytes). It may be corrupted or a placeholder.`,
        });
      }
    }

    // Check media count
    if (property.media.length === 0) {
      issues.push({
        type: 'no_media',
        severity: 'error',
        message: 'No property images uploaded. Listings without photos receive significantly fewer bids.',
      });
    } else if (property.media.length < 3) {
      issues.push({
        type: 'low_media_count',
        severity: 'warning',
        message: `Only ${property.media.length} image(s) uploaded. Recommend at least 5 high-quality photos.`,
      });
    }

    // Check verification badge
    if (!property.hasVerificationBadge) {
      issues.push({
        type: 'unverified',
        severity: 'info',
        message: 'Property has not received a verification badge. Submit all required documents to request verification.',
      });
    }

    const hasCriticalIssues = issues.some((i) => i.severity === 'error');

    const recommendedActions: string[] = [];
    if (missingDocuments.length > 0)
      recommendedActions.push(`Upload missing documents: ${missingDocuments.map(this.formatDocType).join(', ')}`);
    if (!property.reraNumber)
      recommendedActions.push('Add RERA registration number in property details');
    if (property.media.length < 3)
      recommendedActions.push('Upload at least 5 high-quality property photos');
    if (!property.hasVerificationBadge && missingDocuments.length === 0)
      recommendedActions.push('Request property verification from your dashboard');

    this.aiLogs.log({
      agentType: 'document_analysis',
      requestData: { propertyId },
      responseData: { issueCount: issues.length, hasCriticalIssues, missingDocuments },
      modelUsed: 'metadata_checker',
      latencyMs: Date.now() - startTime,
      confidenceScore: hasCriticalIssues ? 0.9 : 0.7,
    }).catch(() => {});

    return {
      propertyId,
      totalDocuments: property.documents.length,
      issues,
      hasCriticalIssues,
      missingDocuments,
      recommendedActions,
      disclaimer:
        'This is an automated metadata check. It does not constitute legal verification. Contact a qualified legal professional for property due diligence.',
    };
  }

  private formatDocType(type: string): string {
    const labels: Record<string, string> = {
      title_deed: 'Title Deed',
      tax_receipt: 'Tax Receipt',
      encumbrance: 'Encumbrance Certificate',
      rera_certificate: 'RERA Certificate',
      other: 'Other',
    };
    return labels[type] ?? type;
  }
}
