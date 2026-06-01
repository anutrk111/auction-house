import { IsString } from 'class-validator';

export class EndEarlyAuctionDto {
  @IsString()
  reason: string;
}
