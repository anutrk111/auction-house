import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ReraService } from './rera.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('RERA')
@Controller('rera')
export class ReraController {
  constructor(private reraService: ReraService) {}

  @Post('verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify RERA number (seller)' })
  verifyRera(@Body() body: { reraNumber: string; state: string }) {
    return this.reraService.verifyReraNumber(body.reraNumber, body.state);
  }

  @Get(':reraId')
  @ApiOperation({ summary: 'Get RERA record (public)' })
  getReraRecord(@Param('reraId') reraId: string) {
    return this.reraService.getReraRecord(reraId);
  }
}
