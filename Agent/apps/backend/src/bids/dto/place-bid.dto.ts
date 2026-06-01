import { IsUUID, IsNumber, Min } from 'class-validator';

export class PlaceBidDto {
  @IsUUID()
  auctionId: string;

  @IsNumber()
  @Min(1)
  amount: number;
}
