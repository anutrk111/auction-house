import { Controller, Get, Post, Body, Param, Query, UseGuards, Req, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FilesInterceptor } from '@nestjs/platform-express';
import { InvestigatorService } from './investigator.service';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';

@Controller('investigator')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class InvestigatorController {
  constructor(private readonly investigatorService: InvestigatorService) {}

  @Get('assignments')
  @Roles('investigator')
  getAssignments(@Req() req: any, @Query() query: { status?: string; page?: number; limit?: number }) {
    return this.investigatorService.getAssignments(req.user.userId, query);
  }

  @Get('assignments/:assignmentId')
  @Roles('investigator', 'admin', 'super_admin')
  getAssignmentDetail(@Req() req: any, @Param('assignmentId') assignmentId: string) {
    return this.investigatorService.getAssignmentDetail(req.user.userId, assignmentId);
  }

  @Post('assignments/:assignmentId/accept')
  @Roles('investigator')
  acceptAssignment(@Req() req: any, @Param('assignmentId') assignmentId: string) {
    return this.investigatorService.acceptAssignment(req.user.userId, assignmentId);
  }

  @Post('visits')
  @Roles('investigator')
  startVisit(@Req() req: any, @Body() body: { assignmentId: string; startLatitude: number; startLongitude: number }) {
    return this.investigatorService.startVisit(req.user.userId, body);
  }

  @Post('visits/:visitId/media')
  @Roles('investigator')
  @UseInterceptors(FilesInterceptor('files'))
  recordMedia(
    @Req() req: any,
    @Param('visitId') visitId: string,
    @UploadedFiles() files: any[],
    @Body() metadata: { mediaType: string; latitude: number; longitude: number; capturedAt: string },
  ) {
    return this.investigatorService.recordMedia(req.user.userId, visitId, files, metadata);
  }

  @Post('visits/:visitId/submit')
  @Roles('investigator')
  submitVisitReport(@Req() req: any, @Param('visitId') visitId: string, @Body() body: {
    propertyCondition: string; occupancyStatus: string; verificationNotes: string;
    isVerified: boolean; endLatitude: number; endLongitude: number;
  }) {
    return this.investigatorService.submitVisitReport(req.user.userId, visitId, body);
  }

  @Get('visits')
  @Roles('investigator', 'admin', 'super_admin')
  getVisitHistory(@Req() req: any, @Query() query: { status?: string; page?: number; limit?: number }) {
    return this.investigatorService.getVisitHistory(req.user.userId, query);
  }

  @Get('visits/:visitId')
  @Roles('investigator', 'admin', 'super_admin')
  getVisitDetail(@Req() req: any, @Param('visitId') visitId: string) {
    return this.investigatorService.getVisitDetail(req.user.userId, visitId);
  }
}
