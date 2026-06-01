import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CertificatesService } from './certificates.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Auction Certificates')
@Controller('auction-certificates')
export class CertificatesController {
  constructor(private certificatesService: CertificatesService) {}

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my auction certificates (buyer)' })
  getMine(@CurrentUser('userId') userId: string) {
    return this.certificatesService.getMine(userId);
  }

  @Get(':certificateId')
  @ApiOperation({ summary: 'Get certificate by ID (public)' })
  getById(@Param('certificateId') certificateId: string) {
    return this.certificatesService.getById(certificateId);
  }
}
