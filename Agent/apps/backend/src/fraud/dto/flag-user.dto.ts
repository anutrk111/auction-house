import { IsString, IsUUID } from 'class-validator';

export class FlagUserDto {
  @IsUUID()
  userId: string;

  @IsString()
  reason: string;
}
