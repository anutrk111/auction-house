import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenaiService } from './openai.service';
import { AiLogsService } from './ai-logs.service';

@Injectable()
export class SellerAgentService {
  constructor(
    private prisma: PrismaService,
    private openai: OpenaiService,
    private aiLogs: AiLogsService,
  ) {}

  async getInsights(sellerId: string) {
    const properties = await this.prisma.property.findMany({
      where: { sellerId },
      include: {
        auctions: {
          include: { bids: true },
        },
      },
    });

    const totalListings = properties.length;
    const activeAuctions = properties.filter(
      (p) => p.auctions.some((a) => a.status === 'active'),
    ).length;
    const soldCount = properties.filter((p) => p.status === 'sold').length;
    const totalBids = properties.reduce(
      (sum, p) => sum + p.auctions.reduce((s, a) => s + a.bids.length, 0),
      0,
    );

    const avgBidPerAuction = activeAuctions > 0 ? Math.round(totalBids / Math.max(activeAuctions, 1)) : 0;

    return {
      totalListings,
      activeAuctions,
      soldCount,
      totalBids,
      avgBidPerAuction,
      tips: [
        'List properties with high-quality images to increase bid engagement by up to 40%',
        'Set a competitive reserve price to attract more bidders',
        'Respond to buyer inquiries promptly during active auctions',
      ],
    };
  }

  async getListingSuggestions(propertyId: string, userId?: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) throw new Error('Property not found');

    if (userId) {
      const seller = await this.prisma.seller.findUnique({ where: { userId } });
      if (!seller || property.sellerId !== seller.id) {
        throw new Error('You do not own this property');
      }
    }

    const startTime = Date.now();
    const prompt = `Suggest improvements for this property listing:
Title: ${property.title}
Type: ${property.type}
City: ${property.city}
Reserve Price: ₹${property.reservePrice}
Description: ${property.description || 'No description'}

Provide 3-5 specific suggestions with field, current value, suggestion, reason, and impact (high/medium/low).`;

    let suggestions: any[];

    if (this.openai.isAvailable()) {
      const response = await this.openai.chat([
        { role: 'system', content: 'You are a real estate listing optimization expert.' },
        { role: 'user', content: prompt },
      ]);
      try {
        const parsed = JSON.parse(response?.content ?? '[]');
        suggestions = Array.isArray(parsed) ? parsed : this.fallbackSuggestions(property);
      } catch {
        suggestions = this.fallbackSuggestions(property);
      }
    } else {
      suggestions = this.fallbackSuggestions(property);
    }

    this.aiLogs.log({
      agentType: 'listing_optimization',
      requestData: { propertyId },
      responseData: { suggestions },
      modelUsed: this.openai.isAvailable() ? 'gpt-4o-mini' : undefined,
      latencyMs: Date.now() - startTime,
    }).catch(() => {});

    return suggestions;
  }

  private fallbackSuggestions(property: any) {
    const suggestions = [];
    if (!property.description || property.description.length < 50) {
      suggestions.push({
        field: 'description',
        currentValue: property.description || '(empty)',
        suggestion: 'Add a detailed description highlighting key features, nearby amenities, and property condition',
        reason: 'Properties with detailed descriptions receive 3x more inquiries',
        impact: 'high',
      });
    }
    if (!property.reraNumber) {
      suggestions.push({
        field: 'reraNumber',
        currentValue: '(not provided)',
        suggestion: 'Add your RERA registration number to build buyer trust',
        reason: 'RERA-registered properties attract more serious bidders',
        impact: 'high',
      });
    }
    if (property.plotArea && property.plotArea < 500) {
      suggestions.push({
        field: 'plotArea',
        currentValue: `${property.plotArea} sq.ft`,
        suggestion: 'Consider highlighting the efficient use of space in your property description',
        reason: 'Smaller plots can appeal to first-time buyers and investors',
        impact: 'medium',
      });
    }
    suggestions.push({
      field: 'images',
      currentValue: '(standard)',
      suggestion: 'Add 5-10 high-resolution images including exterior, interior, and neighborhood views',
      reason: 'Listings with 10+ images sell 60% faster',
      impact: 'medium',
    });
    return suggestions;
  }
}
