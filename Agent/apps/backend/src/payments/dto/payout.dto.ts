import { IsUUID, IsNumber, IsObject, IsOptional } from 'class-validator';

export class PayoutDto {
  @IsUUID()
  auctionId: string;

  @IsUUID()
  sellerId: string;

  @IsNumber()
  amount: number;

  @IsObject()
  @IsOptional()
  deductions?: {
    platformFee: number;
    tds: number;
    gst: number;
  };
}
