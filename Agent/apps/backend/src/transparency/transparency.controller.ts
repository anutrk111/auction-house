import { Controller, Get, Param, Query } from '@nestjs/common';
import { TransparencyService } from './transparency.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Transparency')
@Controller('transparency')
export class TransparencyController {
  constructor(private transparencyService: TransparencyService) {}

  @Get('auctions')
  @ApiOperation({ summary: 'Public auction results ledger' })
  getAuctions(@Query() query: any) {
    return this.transparencyService.getPublicAuctionResults(query);
  }

  @Get('certificates/:certificateId')
  @ApiOperation({ summary: 'Verify auction certificate' })
  verifyCertificate(@Param('certificateId') certificateId: string) {
    return this.transparencyService.verifyCertificate(certificateId);
  }

  @Get('properties/:propertyId/history')
  @ApiOperation({ summary: 'Get property auction history' })
  getPropertyHistory(@Param('propertyId') propertyId: string) {
    return this.transparencyService.getPropertyHistory(propertyId);
  }

  @Get('certificates')
  @ApiOperation({ summary: 'Public certificate statistics' })
  getCertificateStats() {
    return this.transparencyService.getCertificateStats();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Public platform statistics' })
  getStats() {
    return this.transparencyService.getPlatformStats();
  }
}
