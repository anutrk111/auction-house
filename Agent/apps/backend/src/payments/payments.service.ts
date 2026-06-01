import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RazorpayService } from './razorpay.service';
import { FeeCalculatorService } from './fee-calculator.service';
import { AuctionGateway } from '../auctions/auction.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private razorpayService: RazorpayService,
    private feeCalculator: FeeCalculatorService,
    private gateway: AuctionGateway,
    private notificationsService: NotificationsService,
  ) {}

  async createOrder(userId: string, dto: { type: string; auctionId?: string; amount?: number }) {
    try {
      let amount: number;

      if (dto.type === 'deposit') {
        if (!dto.auctionId) throw new BadRequestException('auctionId required for deposit');
        const auction = await this.prisma.auction.findUnique({ where: { id: dto.auctionId } });
        if (!auction) throw new NotFoundException('Auction not found');
        amount = Number(auction.depositAmount || 0);
      } else if (dto.type === 'full_payment') {
        if (!dto.auctionId) throw new BadRequestException('auctionId required for full_payment');
        const auction = await this.prisma.auction.findUnique({ where: { id: dto.auctionId } });
        if (!auction) throw new NotFoundException('Auction not found');
        if (auction.winnerId !== userId && !auction.winningBidId) {
          throw new ForbiddenException('Only winner can pay full amount');
        }
        const winningBid = await this.prisma.bid.findUnique({ where: { id: auction.winningBidId! } });
        if (!winningBid) throw new BadRequestException('No winning bid found');
        const deposit = await this.prisma.deposit.findFirst({
          where: { auctionId: dto.auctionId, buyerId: userId },
        });
        const depositAmount = deposit?.amount.toNumber() || 0;
        amount = winningBid.amount.toNumber() - depositAmount;
      } else if (dto.type === 'commission') {
        if (!dto.auctionId) throw new BadRequestException('auctionId required for commission');
        const auction = await this.prisma.auction.findUnique({ where: { id: dto.auctionId } });
        if (!auction) throw new NotFoundException('Auction not found');
        const fees = await this.feeCalculator.calculateFees(auction.winningBidAmount?.toNumber() || 0);
        amount = fees.platformFee + fees.gst;
      } else if (dto.type === 'direct') {
        amount = dto.amount || 0;
      } else {
        throw new BadRequestException('Invalid payment type');
      }

      if (amount <= 0) throw new BadRequestException('Amount must be > 0');
      if (typeof amount !== 'number' || isNaN(amount)) {
        throw new BadRequestException('Invalid amount');
      }

      let order;
      try {
        order = await this.razorpayService.createOrder({
          amount: Math.round(amount * 100),
          currency: 'INR',
          receipt: `receipt_${dto.type}_${Date.now()}`,
          notes: { userId, paymentType: dto.type, auctionId: dto.auctionId || '' },
        });
      } catch (razErr: any) {
        throw razErr;
      }
      if (!order || !order.id) throw new Error('Failed to create Razorpay order');

      const payment = await this.prisma.payment.create({
        data: {
          userId,
          auctionId: dto.auctionId || null,
          type: dto.type as any,
          amount,
          currency: 'INR',
          status: 'created',
          razorpayOrderId: order.id,
        },
      });

      await this.prisma.auditLog.create({
        data: {
          entityType: 'payments',
          entityId: payment.id,
          action: 'create_order',
          changes: { type: dto.type, amount, razorpayOrderId: order.id },
          performedBy: userId,
        },
      });

      return {
        orderId: order.id,
        amount,
        currency: 'INR',
        key: process.env.RAZORPAY_KEY_ID || '',
        notes: { userId, paymentType: dto.type },
        suggestedPaymentMethods: amount >= 500000
          ? ['neft', 'rtgs', 'netbanking']
          : ['upi', 'card', 'netbanking'],
      };
    } catch (e: any) {
      throw e;
    }
  }

  async verifyPayment(userId: string, dto: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) {
    const valid = this.razorpayService.verifySignature({
      razorpayOrderId: dto.razorpayOrderId,
      razorpayPaymentId: dto.razorpayPaymentId,
      razorpaySignature: dto.razorpaySignature,
    });

    if (!valid) {
      throw new BadRequestException('Payment signature verification failed');
    }

    const payment = await this.prisma.payment.findFirst({
      where: { razorpayOrderId: dto.razorpayOrderId },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'created') throw new BadRequestException('Payment already verified');

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'captured',
          razorpayPaymentId: dto.razorpayPaymentId,
          razorpaySignature: dto.razorpaySignature,
        },
      });

      if (payment.type === 'deposit') {
        const buyer = await tx.user.findUnique({
          where: { id: userId },
          include: { buyer: true },
        });
        if (buyer?.buyer && payment.auctionId) {
          await tx.deposit.create({
            data: {
              buyerId: buyer.buyer.id,
              auctionId: payment.auctionId,
              paymentId: payment.id,
              amount: payment.amount,
              status: 'held',
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          entityType: 'payments',
          entityId: payment.id,
          action: 'verify',
          changes: {
            status: 'captured',
            razorpayPaymentId: dto.razorpayPaymentId,
            type: payment.type,
          },
          performedBy: userId,
        },
      });
    });

    if (payment.auctionId) {
      this.gateway.emitDepositConfirmed(payment.auctionId, {
        buyerLabel: `Buyer ${userId.substring(0, 8)}`,
        depositAmount: payment.amount.toNumber(),
      });
    }

    await this.notificationsService.createNotification({
      userId,
      type: 'payment',
      title: payment.type === 'deposit' ? 'Deposit confirmed' : 'Payment confirmed',
      body: `Your ${payment.type} of ₹${Number(payment.amount).toLocaleString('en-IN')} was successful`,
      data: { paymentId: payment.id, auctionId: payment.auctionId },
    });

    return { paymentId: payment.id, status: 'captured', message: 'Payment verified' };
  }

  async getHistory(userId: string, query: { type?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const where: any = { userId };
    if (query.type) where.type = query.type;

    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data: data.map((p) => ({
        paymentId: p.id,
        type: p.type,
        amount: p.amount.toNumber(),
        status: p.status,
        razorpayOrderId: p.razorpayOrderId,
        createdAt: p.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
    };
  }

  async payout(userId: string, dto: { auctionId: string; sellerId: string; amount: number; deductions?: any }) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    const isAdmin = user?.role?.name === 'admin' || user?.role?.name === 'super_admin';
    if (!isAdmin) throw new ForbiddenException('Only admins can initiate payouts');

    const fees = await this.feeCalculator.calculateFees(dto.amount);
    const netAmount = dto.amount - fees.platformFee - fees.gst - fees.tds;

    const payment = await this.prisma.payment.create({
      data: {
        userId: dto.sellerId,
        auctionId: dto.auctionId,
        type: 'payout',
        amount: dto.amount,
        currency: 'INR',
        status: 'pending',
        tdsDeducted: fees.tds,
        gstAmount: fees.gst,
        platformFee: fees.platformFee,
        netAmount,
      },
    });

    const result = await this.razorpayService.createPayout({
      accountNumber: process.env.RAZORPAY_ACCOUNT_NUMBER || '',
      amount: netAmount * 100,
      fundAccountId: `fa_${dto.sellerId}`,
      referenceId: `payout_${payment.id}`,
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: result.status === 'processing' ? 'pending' : 'captured',
        razorpayPaymentId: result.id,
        settlementAmount: netAmount,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entityType: 'payments',
        entityId: payment.id,
        action: 'payout',
        changes: { sellerId: dto.sellerId, amount: dto.amount, netAmount, fees },
        performedBy: userId,
      },
    });

    return { payoutId: payment.id, status: 'processing', expectedSettlement: new Date(Date.now() + 3 * 86400000).toISOString() };
  }

  async refund(userId: string, dto: { paymentId: string; reason: string; fullRefund?: boolean }, performedByAdmin = false) {
    const payment = await this.prisma.payment.findUnique({ where: { id: dto.paymentId } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'captured') throw new BadRequestException('Only captured payments can be refunded');

    const amount = dto.fullRefund !== false ? payment.amount.toNumber() : undefined;

    const result = await this.razorpayService.createRefund(payment.razorpayPaymentId || '', amount);

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: dto.paymentId },
        data: {
          status: 'refunded',
          refundReason: dto.reason,
        },
      });

      await tx.refund.create({
        data: {
          paymentId: dto.paymentId,
          userId: payment.userId,
          amount: amount || payment.amount.toNumber(),
          reason: dto.reason,
          razorpayRefundId: result.id,
          status: 'completed',
          processedBy: performedByAdmin ? userId : undefined,
        },
      });

      if (payment.type === 'deposit') {
        await tx.deposit.updateMany({
          where: { paymentId: dto.paymentId },
          data: { status: 'refunded', refundedAt: new Date() },
        });
      }

      await tx.auditLog.create({
        data: {
          entityType: 'payments',
          entityId: dto.paymentId,
          action: 'refund',
          changes: { amount: amount || payment.amount.toNumber(), reason: dto.reason },
          performedBy: userId,
        },
      });
    });

    await this.notificationsService.createNotification({
      userId: payment.userId,
      type: 'payment',
      title: 'Refund processed',
      body: `Your refund of ₹${(amount || Number(payment.amount)).toLocaleString('en-IN')} has been processed`,
      data: { paymentId: dto.paymentId },
    });

    return { refundId: result.id, status: 'completed' };
  }

  async handleWebhook(body: any, signature: string) {
    const valid = this.razorpayService.verifyWebhookSignature(JSON.stringify(body), signature);
    if (!valid) throw new BadRequestException('Invalid webhook signature');

    const event = body.event;
    const eventId = body.id;

    const alreadyProcessed = await this.prisma.auditLog.findFirst({
      where: { entityType: 'razorpay_webhook', entityId: eventId, action: `webhook_${event}` },
    });
    if (alreadyProcessed) {
      this.logger.log(`Webhook ${eventId} already processed, skipping`);
      return { status: 'ok', idempotent: true };
    }

    if (event === 'payment.captured') {
      const payload = body.payload.payment.entity;
      await this.handlePaymentCaptured(payload);
    } else if (event === 'payment.failed') {
      const payload = body.payload.payment.entity;
      await this.handlePaymentFailed(payload);
    } else if (event === 'refund.processed' || event === 'refund.created') {
      const payload = body.payload.refund.entity;
      await this.handleRefundProcessed(payload);
    }

    await this.prisma.auditLog.create({
      data: {
        entityType: 'razorpay_webhook',
        entityId: eventId,
        action: `webhook_${event}`,
        changes: { event, timestamp: body.created_at },
        performedBy: 'system',
      },
    });

    return { status: 'ok' };
  }

  private async handlePaymentCaptured(payload: any) {
    const orderId = payload.order_id;
    const payment = await this.prisma.payment.findFirst({
      where: { razorpayOrderId: orderId },
    });
    if (!payment || payment.status !== 'created') return;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'captured',
        razorpayPaymentId: payload.id,
        gatewayResponse: payload,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entityType: 'payments',
        entityId: payment.id,
        action: 'webhook_captured',
        changes: { razorpayPaymentId: payload.id },
        performedBy: 'system',
      },
    });
  }

  private async handlePaymentFailed(payload: any) {
    const orderId = payload.order_id;
    const payment = await this.prisma.payment.findFirst({
      where: { razorpayOrderId: orderId },
    });
    if (!payment) return;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'failed',
        failureReason: payload.error_description || 'Payment failed',
        gatewayResponse: payload,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entityType: 'payments',
        entityId: payment.id,
        action: 'webhook_failed',
        changes: { error: payload.error_description },
        performedBy: 'system',
      },
    });
  }

  private async handleRefundProcessed(payload: any) {
    const paymentId = payload.payment_id;
    const payment = await this.prisma.payment.findFirst({
      where: { razorpayPaymentId: paymentId },
    });
    if (!payment) return;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'refunded',
        refundReason: payload.notes?.reason || 'Webhook refund',
        gatewayResponse: payload,
      },
    });

    await this.prisma.refund.updateMany({
      where: { paymentId: payment.id },
      data: {
        status: 'completed',
        razorpayRefundId: payload.id,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entityType: 'payments',
        entityId: payment.id,
        action: 'webhook_refund',
        changes: { razorpayRefundId: payload.id },
        performedBy: 'system',
      },
    });
  }
}
