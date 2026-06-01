import { Controller, Get, Post, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { WatchlistService } from './watchlist.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Watchlists')
@Controller('watchlists')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('buyer')
@ApiBearerAuth()
export class WatchlistController {
  constructor(private watchlistService: WatchlistService) {}

  @Get()
  @ApiOperation({ summary: 'Get buyer watchlists' })
  getWatchlists(@CurrentUser('userId') userId: string, @Query() query: any) {
    return this.watchlistService.getWatchlists(userId, query);
  }

  @Post()
  @ApiOperation({ summary: 'Add to watchlist' })
  addToWatchlist(@CurrentUser('userId') userId: string, @Body() body: any) {
    return this.watchlistService.addToWatchlist(userId, body);
  }

  @Delete(':watchlistId')
  @ApiOperation({ summary: 'Remove from watchlist' })
  removeFromWatchlist(@CurrentUser('userId') userId: string, @Param('watchlistId') watchlistId: string) {
    return this.watchlistService.removeFromWatchlist(userId, watchlistId);
  }
}
