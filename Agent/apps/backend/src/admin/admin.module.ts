import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { AuctionsModule } from '../auctions/auctions.module';

@Module({
  imports: [AuctionsModule],
  providers: [AdminService],
  controllers: [AdminController],
})
export class AdminModule {}
