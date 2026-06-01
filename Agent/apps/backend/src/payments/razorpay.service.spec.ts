import { Test, TestingModule } from '@nestjs/testing';
import { RazorpayService } from './razorpay.service';

describe('RazorpayService', () => {
  let service: RazorpayService;

  beforeAll(() => {
    process.env.RAZORPAY_KEY_SECRET = 'test_secret';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RazorpayService],
    }).compile();

    service = module.get<RazorpayService>(RazorpayService);
  });

  afterAll(() => {
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
  });

  it('should verify valid signature', () => {
    const crypto = require('crypto');
    const orderId = 'order_test_1';
    const paymentId = 'pay_test_1';
    const body = `${orderId}|${paymentId}`;
    const signature = crypto.createHmac('sha256', 'test_secret').update(body).digest('hex');

    const result = service.verifySignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });

    expect(result).toBe(true);
  });

  it('should reject invalid signature', () => {
    const result = service.verifySignature({
      razorpayOrderId: 'order_test_1',
      razorpayPaymentId: 'pay_test_1',
      razorpaySignature: 'invalid_signature',
    });

    expect(result).toBe(false);
  });

  it('should verify webhook signature', () => {
    const crypto = require('crypto');
    const body = '{"event":"payment.captured"}';
    const signature = crypto.createHmac('sha256', 'test_webhook_secret').update(body).digest('hex');

    const result = service.verifyWebhookSignature(body, signature);
    expect(result).toBe(true);
  });

  it('should reject invalid webhook signature', () => {
    const result = service.verifyWebhookSignature('{"event":"test"}', 'bad_sig');
    expect(result).toBe(false);
  });

  it('should create a stub order when Razorpay SDK is not configured', async () => {
    const order = await service.createOrder({
      amount: 50000000,
      currency: 'INR',
    });

    expect(order.id).toContain('order_stub_');
    expect(order.amount).toBe(50000000);
    expect(order.status).toBe('created');
  });

  it('should create a stub refund when Razorpay SDK is not configured', async () => {
    const refund = await service.createRefund('pay_test_1');
    expect(refund.id).toContain('rfnd_stub_');
    expect(refund.status).toBe('processed');
  });
});
