import { IsString, IsOptional } from 'class-validator';

export class CancelAuctionDto {
  @IsString()
  reason: string;
}
