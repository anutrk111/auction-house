import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { OpenaiService } from './openai.service';
import { AiLogsService } from './ai-logs.service';
import { BuyerAgentService } from './buyer-agent.service';
import { SellerAgentService } from './seller-agent.service';
import { AdminAgentService } from './admin-agent.service';
import { DocumentCheckerService } from './document-checker.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [AiController],
  providers: [
    AiService,
    OpenaiService,
    AiLogsService,
    BuyerAgentService,
    SellerAgentService,
    AdminAgentService,
    DocumentCheckerService,
  ],
  exports: [AiService, OpenaiService, DocumentCheckerService],
})
export class AiModule {}
