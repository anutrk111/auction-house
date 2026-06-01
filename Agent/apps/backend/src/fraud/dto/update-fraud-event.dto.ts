import { IsString, IsOptional, IsIn } from 'class-validator';

export class UpdateFraudEventDto {
  @IsString()
  @IsOptional()
  @IsIn(['flagged', 'investigating', 'resolved', 'dismissed'])
  status?: string;

  @IsString()
  @IsOptional()
  @IsIn(['dismissed', 'user_suspended', 'escalated'])
  resolutionAction?: string;

  @IsString()
  @IsOptional()
  resolutionNotes?: string;
}
