import { Controller, Get, Post, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AuctionsService } from './auctions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { CreateAuctionDto } from './dto/create-auction.dto';
import { CancelAuctionDto } from './dto/cancel-auction.dto';
import { EndEarlyAuctionDto } from './dto/end-early-auction.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Auctions')
@Controller('auctions')
export class AuctionsController {
  constructor(private auctionsService: AuctionsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create auction (seller)' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateAuctionDto) {
    return this.auctionsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List auctions (public)' })
  async findAll(@Query() query: { status?: string; city?: string; page?: number; limit?: number }) {
    const result = await this.auctionsService.findAll(query);
    return result.data;
  }

  @Get(':auctionId')
  @ApiOperation({ summary: 'Get auction detail (public)' })
  async findOne(@Param('auctionId') auctionId: string) {
    const result = await this.auctionsService.findOne(auctionId);
    return { ...result, auctionId: result.id };
  }

  @Post(':auctionId/cancel')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel auction (seller/admin)' })
  cancel(
    @Param('auctionId') auctionId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CancelAuctionDto,
  ) {
    return this.auctionsService.cancel(auctionId, userId, dto.reason);
  }

  @Post(':auctionId/end-early')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'End auction early (admin)' })
  endEarly(
    @Param('auctionId') auctionId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: EndEarlyAuctionDto,
  ) {
    return this.auctionsService.endEarly(auctionId, userId, dto.reason);
  }
}
