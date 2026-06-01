import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { KycService } from './kyc.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('KYC')
@Controller('kyc')
export class KycController {
  constructor(private kycService: KycService) {}

  @Post('submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit KYC documents' })
  submitKyc(@CurrentUser('userId') userId: string, @Body() body: any) {
    return this.kycService.submitKyc(userId, body);
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get own KYC status' })
  getKycStatus(@CurrentUser('userId') userId: string) {
    return this.kycService.getKycStatus(userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin', 'support')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List KYC submissions (admin/support)' })
  listKyc(@Query() query: any) {
    return this.kycService.listKycSubmissions(query);
  }

  @Get(':kycId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin', 'support')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get KYC detail (admin/support)' })
  getKycDetail(@Param('kycId') kycId: string) {
    return this.kycService.getKycDetail(kycId);
  }

  @Post(':kycId/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify or reject KYC (admin)' })
  verifyKyc(
    @Param('kycId') kycId: string,
    @Body() body: { action: string; rejectionReason?: string },
    @CurrentUser('userId') userId: string,
  ) {
    return this.kycService.verifyKyc(kycId, body.action, body.rejectionReason, userId);
  }
}
