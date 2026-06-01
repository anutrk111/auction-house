import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        buyer: true,
        seller: true,
        admin: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const { passwordHash, ...safe } = user;
    return {
      ...safe,
      role: user.role?.name,
      buyerProfile: user.buyer ? { bidCount: user.buyer.bidCount, wonCount: user.buyer.wonCount } : undefined,
      sellerProfile: user.seller ? { listedCount: user.seller.listedCount, soldCount: user.seller.soldCount } : undefined,
    };
  }

  async updateProfile(userId: string, data: { fullName?: string; phone?: string; avatarUrl?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (data.phone && data.phone !== user.phone) {
      const existing = await this.prisma.user.findUnique({ where: { phone: data.phone } });
      if (existing) throw new ConflictException('Phone already in use');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, email: true, phone: true, fullName: true, avatarUrl: true, roleId: true, kycStatus: true },
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const valid = await argon2.verify(user.passwordHash, currentPassword, {
      secret: Buffer.from(process.env.ARGON2_SECRET || 'default-secret'),
    });
    if (!valid) throw new ForbiddenException('Current password is incorrect');

    const passwordHash = await argon2.hash(newPassword, {
      secret: Buffer.from(process.env.ARGON2_SECRET || 'default-secret'),
    });
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return { message: 'Password changed' };
  }

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true, buyer: true, seller: true, investigator: true, admin: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async listUsers(query: { role?: string; kycStatus?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = {};
    if (query.kycStatus) where.kycStatus = query.kycStatus;
    if (query.role) {
      const role = await this.prisma.role.findUnique({ where: { name: query.role } });
      if (role) where.roleId = role.id;
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, email: true, phone: true, fullName: true, kycStatus: true, isActive: true, isSuspended: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async updateUserRole(userId: string, role: string) {
    const roleRecord = await this.prisma.role.findUnique({ where: { name: role } });
    if (!roleRecord) throw new NotFoundException('Role not found');

    return this.prisma.user.update({
      where: { id: userId },
      data: { roleId: roleRecord.id },
      select: { id: true, email: true, fullName: true, roleId: true },
    });
  }

  async suspendUser(userId: string, reason: string, durationDays: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: true,
        suspensionReason: reason,
        suspensionUntil: durationDays ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000) : null,
      },
      select: { id: true, email: true, isSuspended: true, suspensionReason: true, suspensionUntil: true },
    });
  }

  async activateUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: false,
        suspensionReason: null,
        suspensionUntil: null,
        isActive: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      select: { id: true, email: true, isActive: true, isSuspended: true },
    });
  }

  async adminResetPassword(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    // Re-use the existing forgotPassword flow via email
    return { message: `Password reset email would be sent to ${user.email}. Use POST /auth/forgot-password with the user email.`, email: user.email };
  }
}
