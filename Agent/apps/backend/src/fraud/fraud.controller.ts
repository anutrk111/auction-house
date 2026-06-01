import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { FraudService } from './fraud.service';
import { UpdateFraudEventDto } from './dto/update-fraud-event.dto';
import { FlagUserDto } from './dto/flag-user.dto';
import { CreateApprovalRequestDto, ReviewApprovalDto } from './dto/approval-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Fraud Detection')
@Controller('fraud')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
@ApiBearerAuth()
export class FraudController {
  constructor(private fraudService: FraudService) {}

  @Get('scores')
  @ApiOperation({ summary: 'List fraud scores' })
  getScores(@Query() query: { page?: number; limit?: number; riskLevel?: string }) {
    return this.fraudService.scoringService.getScores(query);
  }

  @Get('scores/:userId')
  @Roles('admin', 'super_admin', 'buyer', 'seller')
  @ApiOperation({ summary: 'Get fraud score for a user (own only for non-admin)' })
  getScore(@Param('userId') userId: string, @CurrentUser() user: any) {
    // Non-admin users can only view their own fraud score.
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
    if (!isAdmin && user?.userId !== userId) {
      throw new ForbiddenException('You can only view your own fraud score');
    }
    return this.fraudService.scoringService.getScore(userId);
  }

  @Post('scores/:userId/recalculate')
  @ApiOperation({ summary: 'Recalculate fraud score for a user' })
  recalculateScore(@Param('userId') userId: string) {
    return this.fraudService.scoringService.calculateScore(userId);
  }

  @Get('events')
  @ApiOperation({ summary: 'List fraud events' })
  getEvents(@Query() query: { page?: number; limit?: number; status?: string; severity?: string; eventType?: string }) {
    return this.fraudService.getEvents(query);
  }

  @Get('events/:id')
  @ApiOperation({ summary: 'Get fraud event details' })
  getEvent(@Param('id') id: string) {
    return this.fraudService.getEvent(id);
  }

  @Patch('events/:id')
  @ApiOperation({ summary: 'Update fraud event status/resolution' })
  updateEvent(
    @Param('id') id: string,
    @Body() dto: UpdateFraudEventDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.fraudService.updateEvent(id, dto, userId);
  }

  @Get('shill-bidding')
  @ApiOperation({ summary: 'List shill bidding alerts' })
  getShillAlerts(@Query() query: { page?: number; limit?: number }) {
    return this.fraudService.shillBiddingService.getShillAlerts(query);
  }

  @Get('shill-bidding/:auctionId')
  @ApiOperation({ summary: 'Analyze auction for shill bidding' })
  getShillDetail(@Param('auctionId') auctionId: string) {
    return this.fraudService.shillBiddingService.getShillDetail(auctionId);
  }

  @Post('flag-user')
  @ApiOperation({ summary: 'Flag a user for fraudulent activity' })
  flagUser(
    @Body() dto: FlagUserDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.fraudService.flagUser(dto.userId, dto.reason, userId);
  }

  @Post('approval-requests')
  @Roles('admin', 'super_admin', 'buyer', 'seller', 'investigator')
  @ApiOperation({ summary: 'Submit a request for human approval' })
  createApprovalRequest(
    @Body() dto: CreateApprovalRequestDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.fraudService.approvalService.createRequest({
      action: dto.action,
      entityType: dto.entityType,
      entityId: dto.entityId,
      reason: dto.reason,
      metadata: dto.metadata,
      requestedBy: userId,
    });
  }

  @Get('approval-requests')
  @ApiOperation({ summary: 'List pending approval requests' })
  getPendingApprovals(@Query() query: { page?: number; limit?: number }) {
    return this.fraudService.approvalService.getPendingRequests(query.page, query.limit);
  }

  @Post('approval-requests/:id/approve')
  @ApiOperation({ summary: 'Approve a pending request' })
  approveRequest(
    @Param('id') id: string,
    @Body() dto: ReviewApprovalDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.fraudService.approvalService.approveRequest(id, dto.notes, userId);
  }

  @Post('approval-requests/:id/reject')
  @ApiOperation({ summary: 'Reject a pending request' })
  rejectRequest(
    @Param('id') id: string,
    @Body() dto: ReviewApprovalDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.fraudService.approvalService.rejectRequest(id, dto.notes, userId);
  }
}
