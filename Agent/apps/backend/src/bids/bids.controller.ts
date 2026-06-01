import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { BidsService } from './bids.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { PlaceBidDto } from './dto/place-bid.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Bids')
@Controller('bids')
export class BidsController {
  constructor(private bidsService: BidsService) {}

  @Post('place')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Place a bid (buyer)' })
  place(@CurrentUser('userId') userId: string, @Body() dto: PlaceBidDto) {
    return this.bidsService.place(userId, dto);
  }

  @Get('history/:auctionId')
  @ApiOperation({ summary: 'Get bid history for auction (public)' })
  getHistory(@Param('auctionId') auctionId: string) {
    return this.bidsService.getHistory(auctionId);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my bids (buyer)' })
  getMine(@CurrentUser('userId') userId: string, @Query() query: { status?: string; page?: number; limit?: number }) {
    return this.bidsService.getMine(userId, query);
  }

  @Get('winning/:auctionId')
  @ApiOperation({ summary: 'Get winning bid (public)' })
  getWinning(@Param('auctionId') auctionId: string) {
    return this.bidsService.getWinning(auctionId);
  }
}
