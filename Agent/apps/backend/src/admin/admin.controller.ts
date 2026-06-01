import { Controller, Get, Patch, Param, Post, Body, Query, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { AuctionsService } from '../auctions/auctions.service';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'super_admin')
@ApiBearerAuth()
export class AdminController {
  constructor(
    private adminService: AdminService,
    private auctionsService: AuctionsService,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get admin dashboard stats' })
  getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs' })
  getAuditLogs(@Query() query: any) {
    return this.adminService.getAuditLogs(query);
  }

  @Get('config')
  @ApiOperation({ summary: 'Get system config' })
  getConfig() {
    return this.adminService.getConfig();
  }

  @Patch('config')
  @Roles('super_admin')
  @ApiOperation({ summary: 'Update system config (super admin)' })
  updateConfig(@Body() body: any, @CurrentUser('userId') userId: string) {
    const key = Object.keys(body)[0];
    return this.adminService.updateConfig(key, body[key], userId);
  }

  @Get('auctions')
  @ApiOperation({ summary: 'List all auctions (admin)' })
  listAuctions(@Query() query: { status?: string; page?: number; limit?: number }) {
    return this.auctionsService.listAdmin(query);
  }

  @Post('auctions/:auctionId/cancel')
  @ApiOperation({ summary: 'Cancel auction (admin)' })
  cancelAuction(
    @Param('auctionId') auctionId: string,
    @CurrentUser('userId') userId: string,
    @Body() body: { reason: string },
  ) {
    return this.auctionsService.cancel(auctionId, userId, body.reason);
  }

  @Post('auctions/:auctionId/end-early')
  @ApiOperation({ summary: 'End auction early (admin)' })
  endAuctionEarly(
    @Param('auctionId') auctionId: string,
    @CurrentUser('userId') userId: string,
    @Body() body: { reason: string },
  ) {
    return this.auctionsService.endEarly(auctionId, userId, body.reason);
  }
}
