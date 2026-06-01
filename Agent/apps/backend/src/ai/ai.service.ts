import { Injectable } from '@nestjs/common';
import { OpenaiService } from './openai.service';
import { AiLogsService } from './ai-logs.service';
import { BuyerAgentService } from './buyer-agent.service';
import { SellerAgentService } from './seller-agent.service';
import { AdminAgentService } from './admin-agent.service';
import { DocumentCheckerService } from './document-checker.service';

@Injectable()
export class AiService {
  constructor(
    private openai: OpenaiService,
    private aiLogs: AiLogsService,
    private buyerAgent: BuyerAgentService,
    private sellerAgent: SellerAgentService,
    private adminAgent: AdminAgentService,
    private documentChecker: DocumentCheckerService,
  ) {}

  get buyer() { return this.buyerAgent; }
  get seller() { return this.sellerAgent; }
  get admin() { return this.adminAgent; }
  get logs() { return this.aiLogs; }
  get openaiService() { return this.openai; }
  get docChecker() { return this.documentChecker; }
}
