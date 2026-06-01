import { IsString, IsUUID, IsNumber, IsOptional } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  type: 'deposit' | 'full_payment' | 'commission' | 'direct';

  @IsUUID()
  @IsOptional()
  auctionId?: string;

  @IsNumber()
  @IsOptional()
  amount?: number;
}
