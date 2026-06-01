import { Module } from '@nestjs/common';
import { FraudController } from './fraud.controller';
import { FraudService } from './fraud.service';
import { FraudScoringService } from './fraud-scoring.service';
import { ShillBiddingService } from './shill-bidding.service';
import { HumanApprovalService } from './human-approval.service';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [FraudController],
  providers: [
    FraudService,
    FraudScoringService,
    ShillBiddingService,
    HumanApprovalService,
  ],
  exports: [FraudService, FraudScoringService, ShillBiddingService],
})
export class FraudModule {}
