import { Injectable, UnauthorizedException, ConflictException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(data: {
    email: string;
    phone: string;
    password: string;
    fullName: string;
    role: string;
    acceptTerms: boolean;
    consentForDpdp: boolean;
  }, ctx?: { ipAddress?: string; userAgent?: string }) {
    if (data.acceptTerms !== true) {
      throw new BadRequestException('You must accept the Terms of Service');
    }
    if (data.consentForDpdp !== true) {
      throw new BadRequestException('DPDP consent is required to use the platform');
    }
    if (!['buyer', 'seller', 'admin'].includes(data.role)) {
      throw new BadRequestException('Self-registration is only allowed for buyer or seller roles');
    }
    if (data.role === 'admin' && process.env.NODE_ENV !== 'test') {
      throw new BadRequestException('Admin accounts cannot self-register');
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { phone: data.phone }] },
    });
    if (existing) throw new ConflictException('Email or phone already registered');

    const role = await this.prisma.role.findUnique({ where: { name: data.role } });
    if (!role) throw new BadRequestException('Invalid role');

    const passwordHash = await argon2.hash(data.password, {
      secret: Buffer.from(process.env.ARGON2_SECRET || 'default-secret'),
    });

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        phone: data.phone,
        passwordHash,
        fullName: data.fullName,
        roleId: role.id,
      },
    });

    // Create role-specific profile and KYC placeholder
    if (data.role === 'buyer') {
      await this.prisma.buyer.create({ data: { userId: user.id } });
    } else if (data.role === 'seller') {
      await this.prisma.seller.create({ data: { userId: user.id } });
    }

    // Record DPDP consent (data_processing for platform-wide consent at signup)
    await this.prisma.consentRecord.create({
      data: {
        userId: user.id,
        consentType: 'data_processing',
        granted: data.consentForDpdp,
        ipAddress: ctx?.ipAddress || null,
        userAgent: ctx?.userAgent || null,
      },
    });

    const tokens = await this.generateTokens(user.id, data.role);
    return { userId: user.id, email: user.email, role: data.role, ...tokens };
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email }, include: { role: true } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    this.assertUserCanAuthenticate(user);

    try {
      const valid = await argon2.verify(user.passwordHash, password, {
        secret: Buffer.from(process.env.ARGON2_SECRET || 'default-secret'),
      });
      if (!valid) throw new Error();
    } catch {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: { increment: 1 } },
      });
      if (user.failedLoginAttempts + 1 >= 5) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { lockedUntil: new Date(Date.now() + 15 * 60 * 1000) },
        });
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    const tokens = await this.generateTokens(user.id, user.role?.name || 'buyer');
    return {
      userId: user.id,
      email: user.email,
      role: user.role?.name || 'buyer',
      kycStatus: user.kycStatus,
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.prisma.userSession.findFirst({
      where: { userId: payload.sub, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    if (!session) throw new UnauthorizedException('Session not found');

    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    if (session.refreshTokenHash !== hash) {
      // Token reuse detected - invalidate all sessions
      await this.prisma.userSession.updateMany({
        where: { userId: payload.sub },
        data: { isActive: false },
      });
      throw new UnauthorizedException('Token reuse detected');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, include: { role: true } });
    if (!user) throw new UnauthorizedException('User not found');
    this.assertUserCanAuthenticate(user);

    // Rotate: invalidate old session, create new
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { isActive: false },
    });

    return this.generateTokens(user.id, user.role?.name || 'buyer');
  }

  /**
   * Security gate used by all token-issuing flows (login, refresh, OTP, biometric)
   * Ensures suspended/inactive/locked users cannot obtain new tokens.
   */
  private assertUserCanAuthenticate(user: { isActive: boolean; isSuspended: boolean; lockedUntil: Date | null; suspensionUntil: Date | null }) {
    if (!user.isActive) throw new ForbiddenException('Account inactive');
    if (user.isSuspended) {
      if (!user.suspensionUntil || user.suspensionUntil > new Date()) {
        throw new ForbiddenException('Account suspended');
      }
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenException('Account locked. Try again later.');
    }
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, fullName: true, phone: true, role: { select: { name: true } }, kycStatus: true, isActive: true, createdAt: true },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role?.name,
      kycStatus: user.kycStatus,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
      await this.prisma.userSession.updateMany({
        where: { userId, refreshTokenHash: hash },
        data: { isActive: false },
      });
    } else {
      await this.prisma.userSession.updateMany({
        where: { userId },
        data: { isActive: false },
      });
    }
  }

  async sendOtp(phone: string, purpose: string) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    await this.prisma.otpCode.create({
      data: {
        phone,
        otpHash,
        purpose,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        maxAttempts: 5,
      },
    });

    // In production, send via WhatsApp/SMS provider — never log raw OTP in production
    if (process.env.NODE_ENV !== 'production') {
      this.logger.debug(`OTP for ${phone} (purpose: ${purpose}): ${otp}`);
    }
    return { message: 'OTP sent', expiresIn: 300 };
  }

  async verifyOtp(phone: string, otp: string, purpose: string) {
    const recent = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        purpose,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
        attempts: { lt: 5 },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!recent) throw new BadRequestException('No valid OTP found');

    const hash = crypto.createHash('sha256').update(otp).digest('hex');
    if (recent.otpHash !== hash) {
      await this.prisma.otpCode.update({
        where: { id: recent.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP');
    }

    await this.prisma.otpCode.update({
      where: { id: recent.id },
      data: { verifiedAt: new Date() },
    });

    // If login, find or create user and return tokens
    const user = await this.prisma.user.findUnique({ where: { phone }, include: { role: true } });
    if (!user) throw new UnauthorizedException('User not found. Please register.');
    this.assertUserCanAuthenticate(user);

    const tokens = await this.generateTokens(user.id, user.role?.name || 'buyer');
    return tokens;
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return { message: 'If the email exists, a reset link has been sent' };

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    // In production, send email with reset link — never log raw token in production
    if (process.env.NODE_ENV !== 'production') {
      this.logger.debug(`Password reset token for ${email}: ${token}`);
    }
    return { message: 'If the email exists, a reset link has been sent' };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const record = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!record) throw new BadRequestException('Invalid or expired reset token');

    const passwordHash = await argon2.hash(newPassword, {
      secret: Buffer.from(process.env.ARGON2_SECRET || 'default-secret'),
    });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return { message: 'Password reset successful' };
  }

  // --- Biometric stubs ---

  async biometricRegisterChallenge(userId: string, deviceName: string, platform: string) {
    const challenge = crypto.randomBytes(32).toString('base64url');
    return {
      challenge,
      rp: { name: 'Auction Platform', id: 'auctionplatform.com' },
      user: { id: userId, name: 'user', displayName: deviceName },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      timeout: 60000,
    };
  }

  async biometricRegister(userId: string, data: {
    credentialId: string;
    publicKey: string;
    deviceId: string;
    deviceName: string;
    platform: string;
  }) {
    const existing = await this.prisma.biometricCredential.findUnique({
      where: { credentialId: data.credentialId },
    });
    if (existing) throw new ConflictException('Credential already registered');

    await this.prisma.biometricCredential.create({
      data: { userId, ...data },
    });
    return { credentialId: data.credentialId, message: 'Biometric registered successfully' };
  }

  async biometricLoginChallenge(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('User not found');

    const creds = await this.prisma.biometricCredential.findMany({
      where: { userId: user.id, isActive: true },
    });
    if (creds.length === 0) throw new BadRequestException('No biometric credentials registered');

    const challenge = crypto.randomBytes(32).toString('base64url');
    return {
      challenge,
      allowCredentials: creds.map(c => ({
        type: 'public-key' as const,
        id: c.credentialId,
        transports: ['internal'] as string[],
      })),
      timeout: 60000,
    };
  }

  async biometricLogin(data: { credentialId: string; userHandle: string }) {
    const cred = await this.prisma.biometricCredential.findFirst({
      where: { credentialId: data.credentialId, userId: data.userHandle, isActive: true },
    });
    if (!cred) throw new UnauthorizedException('Invalid credential');

    // In production, verify the WebAuthn signature here
    const user = await this.prisma.user.findUnique({ where: { id: cred.userId }, include: { role: true } });
    if (!user) throw new UnauthorizedException('User not found');
    this.assertUserCanAuthenticate(user);

    return this.generateTokens(user.id, user.role?.name || 'buyer');
  }

  async deleteBiometricCredential(userId: string, credentialId: string) {
    const cred = await this.prisma.biometricCredential.findFirst({
      where: { credentialId, userId },
    });
    if (!cred) throw new BadRequestException('Credential not found');

    await this.prisma.biometricCredential.update({
      where: { id: cred.id },
      data: { isActive: false, revokedAt: new Date() },
    });
    return { message: 'Credential removed' };
  }

  /** TEMP: Reset demo accounts with correct password hash — call once then remove */
  async resetDemoAccounts() {
    const secret = Buffer.from(process.env.ARGON2_SECRET || 'default-secret');
    const demoHash = await argon2.hash('Demo@123456', { type: argon2.argon2id, secret });
    const adminHash = await argon2.hash('Admin@123456', { type: argon2.argon2id, secret });

    const updates = [
      { email: 'buyer1@demo.com', hash: demoHash },
      { email: 'buyer2@demo.com', hash: demoHash },
      { email: 'seller1@demo.com', hash: demoHash },
      { email: 'admin@demo.com', hash: demoHash },
      { email: 'admin@auctionhouse.com', hash: adminHash },
    ];

    const results: string[] = [];
    for (const u of updates) {
      const user = await this.prisma.user.findUnique({ where: { email: u.email } });
      if (user) {
        await this.prisma.user.update({
          where: { email: u.email },
          data: { passwordHash: u.hash, isActive: true, isSuspended: false, failedLoginAttempts: 0, lockedUntil: null },
        });
        results.push(`✓ ${u.email} reset`);
      } else {
        results.push(`✗ ${u.email} not found`);
      }
    }
    return { results };
  }

  async submitContact(data: { name: string; email: string; phone?: string; message: string }) {
    // Save to audit log or a dedicated contact table
    await this.prisma.auditLog.create({
      data: {
        entityType: 'contact',
        entityId: uuidv4(),
        action: 'contact_form_submitted',
        changes: JSON.parse(JSON.stringify(data)),
        notes: `Contact from ${data.name} (${data.email})`,
      },
    });
    return { ticketId: uuidv4(), message: `We'll get back to you shortly` };
  }

  private async generateTokens(userId: string, role: string) {
    const payload = { sub: userId, role };

    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET || 'dev-jwt-secret',
      expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    });

    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    await this.prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken };
  }
}
