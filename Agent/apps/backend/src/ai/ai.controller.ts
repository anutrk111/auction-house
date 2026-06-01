import { Controller, Get, Post, Param, Body, Query, UseGuards, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AiService } from './ai.service';
import { AiChatDto } from './dto/ai-chat.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('chat')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('buyer', 'seller', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Chat with AI assistant' })
  async chat(@Body() dto: AiChatDto, @CurrentUser() user: any) {
    return this.aiService.buyer.chat(dto.query, user?.userId, dto.sessionId);
  }

  @Get('valuation/:propertyId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('buyer', 'seller', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get property valuation estimate' })
  async getValuation(@Param('propertyId') propertyId: string) {
    return this.aiService.admin.getValuation(propertyId);
  }

  @Get('listing-suggestions/:propertyId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get listing optimization suggestions' })
  async getListingSuggestions(@Param('propertyId') propertyId: string, @CurrentUser('userId') userId: string) {
    return this.aiService.seller.getListingSuggestions(propertyId, userId);
  }

  @Get('bid-recommendation/:auctionId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('buyer', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get bid recommendation' })
  async getBidRecommendation(@Param('auctionId') auctionId: string) {
    return this.aiService.buyer.getBidRecommendation(auctionId);
  }

  @Post('analyze-document')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('buyer', 'seller', 'admin', 'super_admin')
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Analyze a document using AI' })
  async analyzeDocument(
    @UploadedFile() file: any,
    @Body('propertyId') propertyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    if (!file) {
      return { status: 'error', message: 'No file provided' };
    }

    // File validation
    const allowedMimeTypes = [
      'application/pdf',
      'image/jpeg', 'image/png', 'image/tiff',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    const maxSize = 20 * 1024 * 1024; // 20MB

    if (!allowedMimeTypes.includes(file.mimetype)) {
      return { status: 'error', message: 'Unsupported file type. Allowed: PDF, JPEG, PNG, TIFF, DOC, DOCX' };
    }
    if (file.size > maxSize) {
      return { status: 'error', message: 'File too large. Maximum size: 20MB' };
    }

    const startTime = Date.now();
    const analysis = this.aiService.openaiService.isAvailable()
      ? { status: 'File received', fileName: file.originalname, size: file.size, type: file.mimetype }
      : { status: 'File received — AI analysis unavailable (fallback mode)', fileName: file.originalname, size: file.size, type: file.mimetype };

    this.aiService.logs.log({
      agentType: 'document_analysis',
      userId,
      requestData: { propertyId, fileName: file.originalname, fileSize: file.size, mimeType: file.mimetype },
      responseData: analysis,
      latencyMs: Date.now() - startTime,
    }).catch(() => {});

    return analysis;
  }

  @Get('buyer-agent/recommendations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('buyer', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get buyer agent recommendations' })
  async getBuyerRecommendations(@CurrentUser('userId') userId: string) {
    return this.aiService.buyer.getRecommendations(userId);
  }

  @Get('seller-agent/insights')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get seller agent insights' })
  async getSellerInsights(@CurrentUser('userId') userId: string) {
    return this.aiService.seller.getInsights(userId);
  }

  @Get('admin-agent/actions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get AI agent actions pending review' })
  async getAdminActions(@Query() query: { page?: number; limit?: number; status?: string }) {
    return this.aiService.admin.getActions(query);
  }

  @Post('admin-agent/actions/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve an AI action' })
  async approveAction(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.aiService.admin.approveAction(id, userId);
  }

  @Post('admin-agent/actions/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject an AI action with notes' })
  async rejectAction(
    @Param('id') id: string,
    @Body('notes') notes: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.aiService.admin.rejectAction(id, notes, userId);
  }

  @Get('document-check/:propertyId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check property documents for completeness and issues' })
  async checkDocuments(@Param('propertyId') propertyId: string, @CurrentUser('userId') userId: string) {
    return this.aiService.docChecker.checkPropertyDocuments(propertyId, userId);
  }
}
