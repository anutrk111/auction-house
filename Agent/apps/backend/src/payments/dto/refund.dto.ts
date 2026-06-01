import { IsUUID, IsString, IsBoolean, IsOptional } from 'class-validator';

export class RefundDto {
  @IsUUID()
  paymentId: string;

  @IsString()
  reason: string;

  @IsBoolean()
  @IsOptional()
  fullRefund?: boolean;
}
