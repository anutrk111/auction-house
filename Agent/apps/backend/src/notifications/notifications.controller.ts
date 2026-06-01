import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  getNotifications(@CurrentUser('userId') userId: string, @Query() query: any) {
    return this.notificationsService.getNotifications(userId, query);
  }

  @Patch(':notificationId/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  markRead(@CurrentUser('userId') userId: string, @Param('notificationId') notificationId: string) {
    return this.notificationsService.markRead(notificationId, userId);
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  markAllRead(@CurrentUser('userId') userId: string) {
    return this.notificationsService.markAllRead(userId);
  }

  @Post('push-token')
  @ApiOperation({ summary: 'Register push notification token' })
  registerPushToken(@CurrentUser('userId') userId: string, @Body() body: { token: string; platform: string }) {
    return this.notificationsService.registerPushToken(userId, body.token, body.platform);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update notification preferences' })
  updatePreferences(@CurrentUser('userId') userId: string, @Body() body: any) {
    return this.notificationsService.updatePreferences(userId, body);
  }
}
