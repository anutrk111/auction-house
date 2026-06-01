import { IsString, IsUUID, IsDateString, IsNumber, Min, IsBoolean, IsOptional, IsArray } from 'class-validator';

export class CreateAuctionDto {
  @IsUUID()
  propertyId: string;

  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;

  @IsNumber()
  @Min(1)
  reservePrice: number;

  @IsNumber()
  @Min(1)
  minBidIncrement: number;

  @IsNumber()
  @Min(0)
  depositAmount: number;

  @IsBoolean()
  @IsOptional()
  autoExtendEnabled?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(1)
  autoExtendDuration?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  maxAutoExtensions?: number;

  @IsString()
  @IsOptional()
  termsAndConditions?: string;
}
