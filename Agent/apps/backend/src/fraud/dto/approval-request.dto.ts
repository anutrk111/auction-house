import { IsString, IsIn, IsObject, IsOptional } from 'class-validator';

export class CreateApprovalRequestDto {
  @IsString()
  @IsIn(['pause_auction', 'suspend_user', 'approve_kyc', 'reject_kyc', 'release_refund', 'change_reserve', 'escalate_fraud'])
  action: string;

  @IsString()
  entityType: string;

  @IsString()
  entityId: string;

  @IsString()
  reason: string;

  @IsObject()
  metadata: Record<string, any>;
}

export class ReviewApprovalDto {
  @IsString()
  notes: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
