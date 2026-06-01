import { Controller, Get, Post, Body, Query, Headers, UseGuards, InternalServerErrorException } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PayoutDto } from './dto/payout.dto';
import { RefundDto } from './dto/refund.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('create-order')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Razorpay order (buyer)' })
  async createOrder(@CurrentUser('userId') userId: string, @Body() dto: CreateOrderDto) {
    return this.paymentsService.createOrder(userId, dto);
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Razorpay payment (buyer)' })
  verifyPayment(@CurrentUser('userId') userId: string, @Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(userId, dto);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment history' })
  getHistory(@CurrentUser('userId') userId: string, @Query() query: { type?: string; page?: number; limit?: number }) {
    return this.paymentsService.getHistory(userId, query);
  }

  @Post('payout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate payout to seller (admin)' })
  payout(@CurrentUser('userId') userId: string, @Body() dto: PayoutDto) {
    return this.paymentsService.payout(userId, dto);
  }

  @Post('refund')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refund deposit/payment (admin)' })
  refund(@CurrentUser('userId') userId: string, @Body() dto: RefundDto) {
    return this.paymentsService.refund(userId, dto, true);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Razorpay webhook' })
  webhook(@Body() body: any, @Headers('x-razorpay-signature') signature: string) {
    return this.paymentsService.handleWebhook(body, signature);
  }
}
