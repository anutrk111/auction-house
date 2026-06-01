import { IsString, IsOptional, IsUUID } from 'class-validator';

export class AiChatDto {
  @IsString()
  query: string;

  @IsString()
  @IsOptional()
  sessionId?: string;

  @IsUUID()
  @IsOptional()
  propertyId?: string;

  @IsUUID()
  @IsOptional()
  auctionId?: string;
}
