import { Controller, Get, Patch, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  getProfile(@CurrentUser('userId') userId: string) {
    return this.usersService.getProfile(userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user profile' })
  updateProfile(@CurrentUser('userId') userId: string, @Body() body: any) {
    return this.usersService.updateProfile(userId, body);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password' })
  changePassword(@CurrentUser('userId') userId: string, @Body() body: { currentPassword: string; newPassword: string }) {
    return this.usersService.changePassword(userId, body.currentPassword, body.newPassword);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all users (admin)' })
  listUsers(@Query() query: any) {
    return this.usersService.listUsers(query);
  }

  @Get(':userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user by ID (admin)' })
  getUserById(@Param('userId') userId: string) {
    return this.usersService.getUserById(userId);
  }

  @Patch(':userId/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user role (super admin)' })
  updateUserRole(@Param('userId') userId: string, @Body() body: { role: string }) {
    return this.usersService.updateUserRole(userId, body.role);
  }

  @Post(':userId/suspend')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Suspend a user (admin)' })
  suspendUser(@Param('userId') userId: string, @Body() body: { reason: string; durationDays?: number }) {
    return this.usersService.suspendUser(userId, body.reason, body.durationDays || 0);
  }

  @Post(':userId/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate / unsuspend a user (admin)' })
  activateUser(@Param('userId') userId: string) {
    return this.usersService.activateUser(userId);
  }

  @Post(':userId/reset-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send password reset email to user (admin)' })
  adminResetPassword(@Param('userId') userId: string) {
    return this.usersService.adminResetPassword(userId);
  }
}
