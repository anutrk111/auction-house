import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async getNotifications(userId: string, query: { page?: number; limit?: number; unreadOnly?: boolean }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = { userId };
    if (query.unreadOnly) where.isRead = false;

    const [data, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return { data, total, unreadCount, page, limit };
  }

  async markRead(notificationId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { message: 'All notifications marked as read' };
  }

  async registerPushToken(userId: string, token: string, platform: string) {
    // Update all sessions for this user with the push token
    await this.prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { pushToken: token, platform },
    });
    return { message: 'Token registered' };
  }

  async updatePreferences(userId: string, prefs: { email?: boolean; sms?: boolean; push?: boolean; whatsapp?: boolean }) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      update: prefs,
      create: { userId, ...prefs },
    });
  }

  async createNotification(data: { userId: string; type: string; title: string; body?: string; data?: any }) {
    return this.prisma.notification.create({ data });
  }

  async sendSystemNotification(data: { userId: string; title: string; body?: string; channel?: string }) {
    return this.prisma.notification.create({
      data: {
        userId: data.userId,
        type: 'system',
        title: data.title,
        body: data.body || '',
        channel: data.channel || 'in_app',
      },
    });
  }
}
