import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Properties')
@Controller()
export class PropertiesController {
  constructor(private propertiesService: PropertiesService) {}

  @Get('properties')
  @ApiOperation({ summary: 'List/search properties (public)' })
  listProperties(@Query() query: any) {
    return this.propertiesService.listProperties(query);
  }

  @Get('properties/:propertyId')
  @ApiOperation({ summary: 'Get property detail (public)' })
  async getPropertyDetail(@Param('propertyId') propertyId: string) {
    const result = await this.propertiesService.getPropertyDetail(propertyId);
    return { data: result };
  }

  @Post('properties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create property (seller)' })
  async createProperty(@CurrentUser('userId') userId: string, @Body() body: any) {
    const result = await this.propertiesService.createProperty(userId, body);
    return { data: result };
  }

  @Patch('properties/:propertyId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update property (seller)' })
  updateProperty(@CurrentUser('userId') userId: string, @Param('propertyId') propertyId: string, @Body() body: any) {
    return this.propertiesService.updateProperty(userId, propertyId, body);
  }

  @Delete('properties/:propertyId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete property (seller/admin)' })
  deleteProperty(@CurrentUser('userId') userId: string, @Param('propertyId') propertyId: string) {
    return this.propertiesService.deleteProperty(userId, propertyId);
  }

  @Post('properties/:propertyId/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify or reject property (admin)' })
  verifyProperty(@Param('propertyId') propertyId: string, @Body() body: { action: string; rejectionReason?: string }) {
    return this.propertiesService.verifyProperty(propertyId, body.action, body.rejectionReason);
  }

  @Get('properties/:propertyId/documents')
  @ApiOperation({ summary: 'List property documents metadata (public)' })
  getPropertyDocuments(@Param('propertyId') propertyId: string) {
    return this.propertiesService.getPropertyDocuments(propertyId);
  }

  @Post('properties/:propertyId/documents/:documentId/signed-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate document signed URL (authenticated)' })
  getDocumentSignedUrl(
    @Param('propertyId') propertyId: string,
    @Param('documentId') documentId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.propertiesService.getDocumentSignedUrl(propertyId, documentId, userId);
  }

  @Get('property-verifications/:propertyId')
  @ApiOperation({ summary: 'Get property verification status (public badge/details)' })
  getPropertyVerification(@Param('propertyId') propertyId: string) {
    return this.propertiesService.getPropertyVerification(propertyId);
  }
}
