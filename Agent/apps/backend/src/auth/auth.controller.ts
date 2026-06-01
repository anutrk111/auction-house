import { Controller, Post, Get, Delete, Param, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RegisterDto } from './dto/register.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register new user' })
  async register(@Body() body: RegisterDto) {
    const result = await this.authService.register(body);
    return {
      data: {
        user: { userId: result.userId, email: result.email, role: result.role },
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  async login(@Body() body: { email: string; password: string }) {
    const result = await this.authService.login(body.email, body.password);
    return { data: result };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser('userId') userId: string) {
    const result = await this.authService.getProfile(userId);
    return { data: result };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(@Body() body: { refreshToken: string }) {
    const result = await this.authService.refresh(body.refreshToken);
    return { data: result };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and invalidate session' })
  logout(@CurrentUser('userId') userId: string, @Body() body: { refreshToken?: string }) {
    return this.authService.logout(userId, body.refreshToken);
  }

  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send OTP to phone' })
  sendOtp(@Body() body: { phone: string; purpose: string }) {
    return this.authService.sendOtp(body.phone, body.purpose);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP' })
  verifyOtp(@Body() body: { phone: string; otp: string; purpose: string }) {
    return this.authService.verifyOtp(body.phone, body.otp, body.purpose);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send password reset email' })
  forgotPassword(@Body() body: { email: string }) {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password with token' })
  resetPassword(@Body() body: { token: string; password: string }) {
    return this.authService.resetPassword(body.token, body.password);
  }

  // Biometric endpoints
  @Post('biometric/register-challenge')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get WebAuthn registration challenge' })
  biometricRegisterChallenge(
    @CurrentUser('userId') userId: string,
    @Body() body: { deviceName: string; platform: string },
  ) {
    return this.authService.biometricRegisterChallenge(userId, body.deviceName, body.platform);
  }

  @Post('biometric/register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register biometric credential' })
  biometricRegister(@CurrentUser('userId') userId: string, @Body() body: any) {
    return this.authService.biometricRegister(userId, body);
  }

  @Post('biometric/login-challenge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get WebAuthn assertion challenge' })
  biometricLoginChallenge(@Body() body: { email: string }) {
    return this.authService.biometricLoginChallenge(body.email);
  }

  @Post('biometric/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with biometric credential' })
  biometricLogin(@Body() body: any) {
    return this.authService.biometricLogin(body);
  }

  @Delete('biometric/:credentialId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete biometric credential' })
  deleteBiometric(@CurrentUser('userId') userId: string, @Param('credentialId') credentialId: string) {
    return this.authService.deleteBiometricCredential(userId, credentialId);
  }

  /** TEMP: Reset demo account passwords — remove before going live */
  @Post('reset-demo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset demo accounts (temp)' })
  resetDemo() {
    return this.authService.resetDemoAccounts();
  }

  @Post('contact')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit contact form' })
  contact(@Body() body: { name: string; email: string; phone?: string; message: string }) {
    return this.authService.submitContact(body);
  }
}
