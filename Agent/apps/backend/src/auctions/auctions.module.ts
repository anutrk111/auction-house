import { Module } from '@nestjs/common';
import { AuctionsController } from './auctions.controller';
import { AuctionsService } from './auctions.service';
import { AuctionClosingService } from './auction-closing.service';
import { AuctionCronService } from './auction-cron.service';
import { AuctionGateway } from './auction.gateway';
import { BidLedgerService } from '../bids/bid-ledger.service';
import { CertificatesService } from '../certificates/certificates.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [AuctionsController],
  providers: [
    AuctionsService,
    AuctionClosingService,
    AuctionCronService,
    AuctionGateway,
    BidLedgerService,
    CertificatesService,
  ],
  exports: [AuctionsService, AuctionClosingService, AuctionGateway, CertificatesService],
})
export class AuctionsModule {}
