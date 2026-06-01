import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { LoggerModule } from 'nestjs-pino';
const request = require('supertest');

let _phoneCounter = 100;

describe('Auction House API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.RAZORPAY_KEY_ID = '';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(LoggerModule)
      .useModule(LoggerModule.forRoot({
        pinoHttp: { level: 'silent' },
      }))
      .compile();
    process.env.RAZORPAY_KEY_ID = '';

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health', () => {
    it('GET /v1/health should return ok', () => {
      return request(app.getHttpServer())
        .get('/v1/health')
        .expect(200)
        .expect((res: any) => {
          expect(res.body.status).toBe('ok');
          expect(res.body.timestamp).toBeDefined();
        });
    });

    it('GET /v1/health/ready should return status', () => {
      return request(app.getHttpServer())
        .get('/v1/health/ready')
        .expect(200);
    });
  });

  describe('Auth', () => {
    const testUser = {
      fullName: 'Test User',
      email: `test_${Date.now()}@example.com`,
      phone: `+9199999999${_phoneCounter++}`,
      password: 'Test@123456',
      role: 'buyer',
      acceptTerms: true,
      consentForDpdp: true,
    };
    let accessToken: string;
    let refreshToken: string;

    it('POST /v1/auth/register should create a user', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/register')
        .send(testUser)
        .expect(201)
        .expect((res: any) => {
          expect(res.body.data.user).toBeDefined();
          expect(res.body.data.user.email).toBe(testUser.email);
        });
    });

    it('POST /v1/auth/register should reject duplicate email', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/register')
        .send(testUser)
        .expect(409);
    });

    it('POST /v1/auth/login should return tokens', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email: testUser.email, password: testUser.password })
        .expect(200)
        .expect((res: any) => {
          expect(res.body.data.accessToken).toBeDefined();
          expect(res.body.data.refreshToken).toBeDefined();
          accessToken = res.body.data.accessToken;
          refreshToken = res.body.data.refreshToken;
        });
    });

    it('POST /v1/auth/login should reject wrong password', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email: testUser.email, password: 'wrong' })
        .expect(401);
    });

    it('GET /v1/auth/profile should return user with valid token', () => {
      return request(app.getHttpServer())
        .get('/v1/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res: any) => {
          expect(res.body.data.email).toBe(testUser.email);
        });
    });

    it('GET /v1/auth/profile should reject without token', () => {
      return request(app.getHttpServer())
        .get('/v1/auth/profile')
        .expect(401);
    });

    it('POST /v1/auth/refresh should return new tokens', () => {
      return request(app.getHttpServer())
        .post('/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200)
        .expect((res: any) => {
          expect(res.body.data.accessToken).toBeDefined();
          expect(res.body.data.refreshToken).toBeDefined();
        });
    });
  });

  describe('Properties', () => {
    let accessToken: string;
    let propertyId: string;

    beforeAll(async () => {
      const email = `prop_${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/v1/auth/register')
        .send({ fullName: 'Prop Owner', email, phone: `+919988${_phoneCounter++}`, password: 'Test@123456', role: 'seller', acceptTerms: true, consentForDpdp: true });
      const login = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email, password: 'Test@123456' });
      accessToken = login.body.data?.accessToken || '';
    });

    it('POST /v1/properties should create a property', () => {
      return request(app.getHttpServer())
        .post('/v1/properties')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Property',
          type: 'residential',
          address: '123 Test St',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
          price: 5000000,
          reservePrice: 5000000,
        })
        .expect(201)
        .expect((res: any) => {
          expect(res.body.data.title).toBe('Test Property');
          propertyId = res.body.data.id;
        });
    });

    it('GET /v1/properties should list properties', () => {
      return request(app.getHttpServer())
        .get('/v1/properties')
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /v1/properties/:id should return property', () => {
      if (!propertyId) return;
      return request(app.getHttpServer())
        .get(`/v1/properties/${propertyId}`)
        .expect(200)
        .expect((res: any) => {
          expect(res.body.data.id).toBe(propertyId);
        });
    });

    it('GET /v1/properties/:id should return 404 for invalid id', () => {
      return request(app.getHttpServer())
        .get('/v1/properties/non-existent-id')
        .expect(404);
    });
  });

  describe('Auctions', () => {
    let sellerToken: string;
    let buyerToken: string;
    let propertyId: string;
    let auctionId: string;

    beforeAll(async () => {
      const sellerEmail = `seller_auction_${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/v1/auth/register')
        .send({ fullName: 'Seller User', email: sellerEmail, phone: `+919977${_phoneCounter++}`, password: 'Test@123456', role: 'seller', acceptTerms: true, consentForDpdp: true });
      const sellerLogin = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email: sellerEmail, password: 'Test@123456' });
      sellerToken = sellerLogin.body.data?.accessToken || '';

      const buyerEmail = `buyer_auction_${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/v1/auth/register')
        .send({ fullName: 'Buyer User', email: buyerEmail, phone: `+919966${_phoneCounter++}`, password: 'Test@123456', role: 'buyer', acceptTerms: true, consentForDpdp: true });
      const buyerLogin = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email: buyerEmail, password: 'Test@123456' });
      buyerToken = buyerLogin.body.data?.accessToken || '';

      const propRes = await request(app.getHttpServer())
        .post('/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ title: 'Auction Property', type: 'residential', address: '456 Auction Ln', city: 'Delhi', state: 'Delhi', pincode: '110001', price: 10000000, reservePrice: 10000000 });
      propertyId = propRes.body.data?.id || '';
      // Verify the property for auction creation
      if (propertyId) {
        const prisma = app.get(PrismaService);
        await prisma.property.update({ where: { id: propertyId }, data: { status: 'verified' } });
      }
    });

    it('POST /v1/auctions should create an auction', () => {
      const startTime = new Date(Date.now() + 3600000).toISOString();
      const endTime = new Date(Date.now() + 7200000).toISOString();
      return request(app.getHttpServer())
        .post('/v1/auctions')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ propertyId, startTime, endTime, reservePrice: 10000000, minBidIncrement: 100000, depositAmount: 500000, autoExtendEnabled: true, autoExtendDuration: 300, maxAutoExtensions: 5 })
        .expect(201)
        .expect((res: any) => {
          expect(res.body.auctionId).toBeDefined();
          expect(res.body.status).toBe('scheduled');
          auctionId = res.body.auctionId;
        });
    });

    it('POST /v1/auctions should reject with invalid data', () => {
      return request(app.getHttpServer())
        .post('/v1/auctions')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ propertyId: 'nonexistent', startTime: 'invalid', endTime: 'invalid', reservePrice: -1 })
        .expect(400);
    });

    it('GET /v1/auctions should list auctions', () => {
      return request(app.getHttpServer())
        .get('/v1/auctions')
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('GET /v1/auctions/:id should return auction', () => {
      if (!auctionId) return;
      return request(app.getHttpServer())
        .get(`/v1/auctions/${auctionId}`)
        .expect(200)
        .expect((res: any) => {
          expect(res.body.auctionId).toBe(auctionId);
        });
    });

    it('POST /v1/auctions/:id/cancel should cancel draft/scheduled auction', () => {
      return request(app.getHttpServer())
        .post(`/v1/auctions/${auctionId}/cancel`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ reason: 'Test cancellation' })
        .expect(200)
        .expect((res: any) => {
          expect(res.body.status).toBe('cancelled');
        });
    });

    it('GET /v1/bids/history/:id should return empty bid history for cancelled auction', () => {
      if (!auctionId) return;
      return request(app.getHttpServer())
        .get(`/v1/bids/history/${auctionId}`)
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });
  });

  describe('Payments', () => {
    let accessToken: string;

    beforeAll(async () => {
      const email = `pay_${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/v1/auth/register')
        .send({ fullName: 'Payment User', email, phone: `+919955${_phoneCounter++}`, password: 'Test@123456', role: 'buyer', acceptTerms: true, consentForDpdp: true });
      const login = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email, password: 'Test@123456' });
      accessToken = login.body.data?.accessToken || '';
    });

    it('POST /v1/payments/create-order should create Razorpay order', () => {
      return request(app.getHttpServer())
        .post('/v1/payments/create-order')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ type: 'direct', amount: 500000 })
        .expect(201)
        .expect((res: any) => {
          expect(res.body.orderId).toBeDefined();
          expect(res.body.amount).toBe(500000);
        });
    });

    it('POST /v1/payments/verify should verify payment signature', () => {
      return request(app.getHttpServer())
        .post('/v1/payments/verify')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          razorpayOrderId: 'order_MOCK123',
          razorpayPaymentId: 'pay_MOCK456',
          razorpaySignature: 'mock_signature_that_will_fail_verification',
        })
        .expect(400);
    });

    it('POST /v1/payments/create-order should reject without auth', () => {
      return request(app.getHttpServer())
        .post('/v1/payments/create-order')
        .send({ amount: 100000, currency: 'INR' })
        .expect(401);
    });

    it('GET /v1/payments/history should return payment list', () => {
      return request(app.getHttpServer())
        .get('/v1/payments/history')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('POST /v1/payments/refund should reject for non-admin user', () => {
      return request(app.getHttpServer())
        .post('/v1/payments/refund')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ paymentId: 'pay_NONEXISTENT' })
        .expect(403);
    });
  });

  describe('Certificates', () => {
    it('GET /v1/auction-certificates/mine should return 401 without auth', () => {
      return request(app.getHttpServer())
        .get('/v1/auction-certificates/mine')
        .expect(401);
    });

    it('GET /v1/auction-certificates/mine should return empty list for new user', async () => {
      const email = `cert_${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/v1/auth/register')
        .send({ fullName: 'Cert User', email, phone: `+919944${_phoneCounter++}`, password: 'Test@123456', role: 'buyer', acceptTerms: true, consentForDpdp: true });
      const login = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email, password: 'Test@123456' });
      const token = login.body.data?.accessToken || '';
      return request(app.getHttpServer())
        .get('/v1/auction-certificates/mine')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBe(0);
        });
    });
  });

  describe('Admin', () => {
    let adminToken: string;

    beforeAll(async () => {
      const email = `admin_${Date.now()}@example.com`;
      await request(app.getHttpServer())
        .post('/v1/auth/register')
        .send({ fullName: 'Admin User', email, phone: `+919933${_phoneCounter++}`, password: 'Test@123456', role: 'admin', acceptTerms: true, consentForDpdp: true });
      const login = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({ email, password: 'Test@123456' });
      adminToken = login.body.data?.accessToken || '';
    });

    it('GET /v1/admin/dashboard should return 401 without auth', () => {
      return request(app.getHttpServer())
        .get('/v1/admin/dashboard')
        .expect(401);
    });

    it('GET /v1/admin/audit-logs should return 401 without auth', () => {
      return request(app.getHttpServer())
        .get('/v1/admin/audit-logs')
        .expect(401);
    });

    it('GET /v1/admin/config should return 401 without auth', () => {
      return request(app.getHttpServer())
        .get('/v1/admin/config')
        .expect(401);
    });

    it('GET /v1/admin/auctions should list auctions when authenticated', () => {
      return request(app.getHttpServer())
        .get('/v1/admin/auctions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });
  });

  describe('Transparency', () => {
    it('GET /v1/transparency/stats should return platform stats', () => {
      return request(app.getHttpServer())
        .get('/v1/transparency/stats')
        .expect(200)
        .expect((res: any) => {
          expect(res.body.totalAuctions).toBeDefined();
          expect(res.body.totalProperties).toBeDefined();
          expect(res.body.totalUsers).toBeDefined();
        });
    });

    it('GET /v1/transparency/auctions should return auction list', () => {
      return request(app.getHttpServer())
        .get('/v1/transparency/auctions')
        .expect(200)
        .expect((res: any) => {
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('GET /v1/transparency/certificates should return certificate stats', () => {
      return request(app.getHttpServer())
        .get('/v1/transparency/certificates')
        .expect(200)
        .expect((res: any) => {
          expect(res.body.totalCertificates).toBeDefined();
        });
    });
  });
});
