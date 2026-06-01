import { IsEmail, IsString, MinLength, IsIn, IsBoolean } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  phone: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  fullName: string;

  @IsString()
  @IsIn(['buyer', 'seller', 'admin'])
  role: string;

  @IsBoolean()
  acceptTerms: boolean;

  @IsBoolean()
  consentForDpdp: boolean;
}
