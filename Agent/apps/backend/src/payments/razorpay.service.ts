import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class RazorpayService {
  private readonly logger = new Logger(RazorpayService.name);
  private razorpay: any;

  constructor() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (keyId && keySecret) {
      try {
        const Razorpay = require('razorpay');
        this.razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      } catch {
        this.logger.warn('Razorpay SDK not available, using stub');
      }
    } else {
      this.logger.warn('RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET not set, using stub');
    }
  }

  async createOrder(params: {
    amount: number;
    currency?: string;
    receipt?: string;
    notes?: Record<string, string>;
  }): Promise<{
    id: string;
    amount: number;
    currency: string;
    receipt?: string;
    status: string;
  }> {
    if (this.razorpay && process.env.RAZORPAY_KEY_ID) {
      const order = await this.razorpay.orders.create({
        amount: params.amount,
        currency: params.currency || 'INR',
        receipt: params.receipt,
        notes: params.notes,
      });
      return order;
    }

    this.logger.warn('Using stub Razorpay order creation');
    return {
      id: `order_stub_${Date.now()}`,
      amount: params.amount,
      currency: params.currency || 'INR',
      receipt: params.receipt,
      status: 'created',
    };
  }

  /**
   * Verify Razorpay payment signature using HMAC-SHA256.
   *
   * Required env vars:
   *   - RAZORPAY_KEY_SECRET — shared secret for HMAC signing.
   *
   * In production, missing RAZORPAY_KEY_SECRET rejects signatures (fail-closed).
   * In dev/test, missing secret skips verification with a warning (fail-open).
   */
  verifySignature(params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): boolean {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      if (process.env.NODE_ENV === 'production') {
        this.logger.error('RAZORPAY_KEY_SECRET missing in production — rejecting payment signature');
        return false;
      }
      this.logger.warn('No RAZORPAY_KEY_SECRET, skipping signature verification (non-production only)');
      return true;
    }
    if (!params.razorpaySignature) return false;
    const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
    const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');
    if (expectedSignature.length !== params.razorpaySignature.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(params.razorpaySignature));
  }

  verifyWebhookSignature(body: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      // Fail CLOSED in production. In dev/test, skip with a loud warning.
      if (process.env.NODE_ENV === 'production') {
        this.logger.error('RAZORPAY_WEBHOOK_SECRET missing in production — rejecting webhook');
        return false;
      }
      this.logger.warn('No RAZORPAY_WEBHOOK_SECRET, skipping webhook verification (non-production only)');
      return true;
    }
    if (!signature) return false;
    const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');
    if (expectedSignature.length !== signature.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
  }

  async createRefund(paymentId: string, amount?: number): Promise<{ id: string; status: string }> {
    if (this.razorpay) {
      const refund = await this.razorpay.payments.refund(paymentId, amount ? { amount } : {});
      return { id: refund.id, status: refund.status };
    }
    this.logger.warn('Using stub Razorpay refund');
    return { id: `rfnd_stub_${Date.now()}`, status: 'processed' };
  }

  async createPayout(params: {
    accountNumber: string;
    amount: number;
    currency?: string;
    mode?: string;
    purpose?: string;
    fundAccountId: string;
    referenceId: string;
  }): Promise<{ id: string; status: string }> {
    if (this.razorpay) {
      try {
        const payout = await this.razorpay.payouts.create({
            account_number: params.accountNumber,
            amount: params.amount,
            currency: params.currency || 'INR',
            mode: params.mode || 'NEFT',
            purpose: params.purpose || 'payout',
            fund_account_id: params.fundAccountId,
            reference_id: params.referenceId,
        });
        return { id: payout.id, status: payout.status };
      } catch (err) {
        this.logger.warn(`Razorpay payout failed: ${err.message}`);
      }
    }
    this.logger.warn('Using stub Razorpay payout');
    return { id: `pout_stub_${Date.now()}`, status: 'processing' };
  }
}
