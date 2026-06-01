import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { DisputesService } from './disputes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Disputes')
@Controller('disputes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DisputesController {
  constructor(private disputesService: DisputesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a dispute (buyer/seller)' })
  createDispute(@CurrentUser() user: any, @Body() body: any) {
    return this.disputesService.createDispute(user.userId, body);
  }

  @Get()
  @ApiOperation({ summary: 'List disputes' })
  getDisputes(@CurrentUser() user: any, @Query() query: any) {
    return this.disputesService.getDisputes(user.userId, user.role, query);
  }

  @Get(':disputeId')
  @ApiOperation({ summary: 'Get dispute detail' })
  getDisputeDetail(@Param('disputeId') disputeId: string, @CurrentUser() user: any) {
    return this.disputesService.getDisputeDetail(disputeId, user.userId, user.role);
  }

  @Patch(':disputeId/status')
  @UseGuards(RolesGuard)
  @Roles('admin', 'super_admin', 'support')
  @ApiOperation({ summary: 'Update dispute status (admin/support)' })
  updateDisputeStatus(@Param('disputeId') disputeId: string, @Body() body: any) {
    return this.disputesService.updateDisputeStatus(disputeId, body);
  }

  @Post(':disputeId/messages')
  @ApiOperation({ summary: 'Send message in dispute thread' })
  sendMessage(@Param('disputeId') disputeId: string, @CurrentUser() user: any, @Body() body: any) {
    return this.disputesService.sendMessage(disputeId, user.userId, user.role, body);
  }
}
