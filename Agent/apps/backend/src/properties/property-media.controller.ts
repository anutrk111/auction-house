import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { PropertyMediaService } from './property-media.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Property Media')
@Controller('properties/:propertyId/media')
export class PropertyMediaController {
  constructor(private mediaService: PropertyMediaService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'investigator')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload property media' })
  uploadMedia(@Param('propertyId') propertyId: string, @CurrentUser('userId') userId: string, @Body() body: any) {
    return this.mediaService.uploadMedia(propertyId, userId, body.files || [], body.type || 'image');
  }

  @Delete(':mediaId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete property media' })
  deleteMedia(@Param('propertyId') propertyId: string, @Param('mediaId') mediaId: string, @CurrentUser('userId') userId: string) {
    return this.mediaService.deleteMedia(propertyId, mediaId, userId);
  }

  @Get('360')
  @ApiOperation({ summary: 'Get 360° tour (public)' })
  get360Tour(@Param('propertyId') propertyId: string) {
    return this.mediaService.get360Tour(propertyId);
  }
}
