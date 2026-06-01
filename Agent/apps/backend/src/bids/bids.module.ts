import { Module } from '@nestjs/common';
import { BidsController } from './bids.controller';
import { BidsService } from './bids.service';
import { BidLedgerService } from './bid-ledger.service';
import { AuctionGateway } from '../auctions/auction.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Module({
  controllers: [BidsController],
  providers: [BidsService, BidLedgerService, AuctionGateway, NotificationsService],
  exports: [BidsService, BidLedgerService],
})
export class BidsModule {}
