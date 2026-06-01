import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { RazorpayService } from './razorpay.service';
import { FeeCalculatorService } from './fee-calculator.service';
import { AuctionGateway } from '../auctions/auction.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService, RazorpayService, FeeCalculatorService, AuctionGateway, NotificationsService],
  exports: [PaymentsService, FeeCalculatorService],
})
export class PaymentsModule {}
