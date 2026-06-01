import { Module } from '@nestjs/common';
import { InvestigatorController } from './investigator.controller';
import { InvestigatorService } from './investigator.service';

@Module({
  controllers: [InvestigatorController],
  providers: [InvestigatorService],
  exports: [InvestigatorService],
})
export class InvestigatorModule {}
