import { Module } from '@nestjs/common';
import { ReraService } from './rera.service';
import { ReraController } from './rera.controller';

@Module({
  providers: [ReraService],
  controllers: [ReraController],
})
export class ReraModule {}
