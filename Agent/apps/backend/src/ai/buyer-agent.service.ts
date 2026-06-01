import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenaiService } from './openai.service';
import { AiLogsService } from './ai-logs.service';

@Injectable()
export class BuyerAgentService {
  constructor(
    private prisma: PrismaService,
    private openai: OpenaiService,
    private aiLogs: AiLogsService,
  ) {}

  async chat(query: string, userId?: string, sessionId?: string) {
    const startTime = Date.now();

    // Prompt-injection guard: reject obviously dangerous system override attempts
    const dangerousPatterns = [
      /ignore\s+(all\s+)?(previous|above)/i,
      /you\s+are\s+(now|not\s+an?\s+assistant)/i,
      /system\s*(prompt|instruction|message)/i,
      /forget\s+(everything|all)/i,
      /new\s+(instruction|role|persona)/i,
    ];
    for (const pattern of dangerousPatterns) {
      if (pattern.test(query)) {
        this.aiLogs.log({
          agentType: 'chatbot',
          userId,
          sessionId,
          requestData: { query: '[REDACTED - injection attempt]' },
          responseData: { content: 'I cannot process that request. Please ask a legitimate question about our platform.' },
          modelUsed: 'guard',
          latencyMs: Date.now() - startTime,
        }).catch(() => {});
        return { response: 'I cannot process that request. Please ask a legitimate question about our platform.', sessionId };
      }
    }

    const systemPrompt = `You are a helpful auction assistant for buyers. 
You help users understand properties, auctions, bidding strategies, and the platform.
You do NOT place bids, change reserve prices, or execute financial actions.
Provide clear, concise information to help buyers make informed decisions.`;

    let result: { content: string; modelUsed?: string; tokensUsed?: number };

    if (this.openai.isAvailable()) {
      try {
        const messages = [
          { role: 'system' as const, content: systemPrompt },
          { role: 'user' as const, content: query.substring(0, 2000) }, // Truncate to limit injection surface
        ];
        const response = await this.openai.chat(messages);
        result = {
          content: response?.content ?? this.fallbackResponse(query),
          modelUsed: response?.modelUsed,
          tokensUsed: response?.tokensUsed,
        };
      } catch (err: any) {
        if (err?.message?.includes('timeout') || err?.message?.includes('timed out')) {
          result = { content: 'The AI service timed out. Please try again later.' };
        } else {
          result = { content: this.fallbackResponse(query) };
        }
      }
    } else {
      result = {
        content: this.fallbackResponse(query),
      };
    }

    this.aiLogs.log({
      agentType: 'chatbot',
      userId,
      sessionId,
      requestData: { query },
      responseData: { content: result.content },
      modelUsed: result.modelUsed,
      tokensUsed: result.tokensUsed,
      latencyMs: Date.now() - startTime,
    }).catch(() => {});

    return { response: result.content, sessionId };
  }

  async getRecommendations(_userId?: string) {
    const properties = await this.prisma.property.findMany({
      where: { status: 'published' },
      include: {
        auctions: {
          where: { status: 'active' },
          select: { id: true, currentHighestBid: true, endTime: true, reservePrice: true },
        },
      },
      take: 20,
    });

    const recommendations = properties
      .filter((p) => p.auctions.length > 0)
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        title: p.title,
        city: p.city,
        type: p.type,
        reservePrice: Number(p.reservePrice),
        currentPrice: p.auctions[0]?.currentHighestBid ? Number(p.auctions[0].currentHighestBid) : Number(p.reservePrice),
        reason: this.generateRecommendationReason(p),
      }));

    return recommendations;
  }

  async getBidRecommendation(auctionId: string) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        property: true,
        bids: { orderBy: { amount: 'desc' }, take: 10 },
      },
    });

    if (!auction) throw new Error('Auction not found');

    const highestBid = auction.bids[0]?.amount ? Number(auction.bids[0].amount) : Number(auction.reservePrice);
    const minIncrement = Number(auction.minBidIncrement);
    const suggestedIncrement = Math.max(highestBid * 0.02, minIncrement);
    const suggestedBid = highestBid + suggestedIncrement;
    const remainingTime = new Date(auction.endTime).getTime() - Date.now();
    const isLastMinute = remainingTime < 300000;

    return {
      currentHighestBid: highestBid,
      suggestedBid: Math.ceil(suggestedBid / 1000) * 1000,
      reservePrice: Number(auction.reservePrice),
      minIncrement,
      bidCount: auction.bids.length,
      remainingSeconds: Math.max(0, Math.floor(remainingTime / 1000)),
      isLastMinute,
      strategy: isLastMinute
        ? 'Last minute bidding — place your max bid now'
        : 'Steady bidding — consider incremental bids to gauge competition',
    };
  }

  private fallbackResponse(query: string): string {
    const q = query.toLowerCase();
    if (q.includes('bid') || q.includes('bidding'))
      return 'To place a bid, navigate to the active auction page and use the "Place Bid" button. Your bid must exceed the current highest bid by at least the minimum increment.';
    if (q.includes('property') || q.includes('search'))
      return 'You can browse properties by city, type, or price range using the search filters on the properties page.';
    if (q.includes('payment') || q.includes('pay'))
      return 'Payments are processed through our secure payment gateway. You can use credit/debit cards, net banking, or UPI.';
    if (q.includes('kyc'))
      return 'KYC verification is required before you can place bids. Submit your PAN and Aadhaar details in the KYC section of your profile.';
    if (q.includes('certificate'))
      return 'After winning an auction and completing payment, a digital certificate is generated and available in your Certificates section.';
    return 'I can help you with property searches, bidding strategies, payment guidance, and platform navigation. What would you like to know?';
  }

  private generateRecommendationReason(property: any): string {
    if (property.type === 'residential') return 'Popular residential listing with active bidding';
    if (property.city === 'Mumbai' || property.city === 'Bangalore')
      return 'High-demand area with strong price appreciation';
    return 'Competitively priced property in a growing market';
  }
}
