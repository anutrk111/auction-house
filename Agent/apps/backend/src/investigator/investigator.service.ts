import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InvestigatorService {
  constructor(private prisma: PrismaService) {}

  private async getInvestigatorId(userId: string): Promise<string> {
    const investigator = await this.prisma.investigator.findUnique({ where: { userId } });
    if (!investigator) throw new ForbiddenException('User is not an investigator');
    return investigator.id;
  }

  async getAssignments(userId: string, query: { status?: string; page?: number; limit?: number }) {
    const investigatorId = await this.getInvestigatorId(userId);
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = { investigatorId };
    if (query.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.investigatorAssignment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { assignedAt: 'desc' },
        include: {
          property: { select: { id: true, title: true, address: true, city: true, state: true } },
        },
      }),
      this.prisma.investigatorAssignment.count({ where }),
    ]);

    return {
      data: data.map((a) => ({
        assignmentId: a.id,
        propertyId: a.propertyId,
        propertyTitle: a.property.title,
        propertyAddress: `${a.property.address}, ${a.property.city}, ${a.property.state}`,
        assignedAt: a.assignedAt,
        status: a.status,
        deadline: a.deadline,
        payoutAmount: a.payoutAmount,
      })),
      total,
      page,
      limit,
    };
  }

  async getAssignmentDetail(userId: string, assignmentId: string) {
    const investigatorId = await this.getInvestigatorId(userId);
    const assignment = await this.prisma.investigatorAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        property: { select: { id: true, title: true, address: true, city: true, state: true, latitude: true, longitude: true } },
        visits: { select: { id: true, status: true, startTime: true } },
      },
    });

    if (!assignment) throw new NotFoundException('Assignment not found');
    if (assignment.investigatorId !== investigatorId) throw new ForbiddenException('Not your assignment');

    return {
      assignmentId: assignment.id,
      propertyId: assignment.propertyId,
      propertyTitle: assignment.property.title,
      propertyAddress: `${assignment.property.address}, ${assignment.property.city}, ${assignment.property.state}`,
      assignedAt: assignment.assignedAt,
      deadline: assignment.deadline,
      status: assignment.status,
      payoutAmount: assignment.payoutAmount,
      propertyLatitude: assignment.property.latitude,
      propertyLongitude: assignment.property.longitude,
      visits: assignment.visits,
      assignedBy: assignment.assignedBy,
    };
  }

  async acceptAssignment(userId: string, assignmentId: string) {
    const investigatorId = await this.getInvestigatorId(userId);
    const assignment = await this.prisma.investigatorAssignment.findUnique({ where: { id: assignmentId } });
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (assignment.investigatorId !== investigatorId) throw new ForbiddenException('Not your assignment');
    if (assignment.status !== 'pending') throw new BadRequestException('Assignment is not pending');

    return this.prisma.investigatorAssignment.update({
      where: { id: assignmentId },
      data: { status: 'accepted', acceptedAt: new Date() },
      select: { id: true, status: true },
    });
  }

  async startVisit(userId: string, data: { assignmentId: string; startLatitude: number; startLongitude: number }) {
    const investigatorId = await this.getInvestigatorId(userId);
    const assignment = await this.prisma.investigatorAssignment.findUnique({ where: { id: data.assignmentId } });
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (assignment.investigatorId !== investigatorId) throw new ForbiddenException('Not your assignment');
    if (assignment.status === 'completed') throw new BadRequestException('Assignment already completed');

    if (assignment.status === 'pending') {
      await this.prisma.investigatorAssignment.update({
        where: { id: data.assignmentId },
        data: { status: 'in_progress', acceptedAt: new Date() },
      });
    }

    return this.prisma.investigatorVisit.create({
      data: {
        assignmentId: data.assignmentId,
        investigatorId,
        status: 'in_progress',
        startLatitude: data.startLatitude,
        startLongitude: data.startLongitude,
        startTime: new Date(),
      },
      select: { id: true, status: true, startTime: true },
    });
  }

  async recordMedia(userId: string, visitId: string, files: any[], metadata: {
    mediaType: string; latitude: number; longitude: number; capturedAt: string;
  }) {
    const investigatorId = await this.getInvestigatorId(userId);
    const visit = await this.prisma.investigatorVisit.findUnique({ where: { id: visitId } });
    if (!visit) throw new NotFoundException('Visit not found');
    if (visit.investigatorId !== investigatorId) throw new ForbiddenException('Not your visit');

    const assignment = await this.prisma.investigatorAssignment.findUnique({ where: { id: visit.assignmentId } });
    if (!assignment) throw new NotFoundException('Assignment not found');

    const mediaRecords = files.map((file: any) => ({
      visitId,
      propertyId: assignment.propertyId,
      type: metadata.mediaType || 'photo_regular',
      url: `https://s3.amazonaws.com/uploads/${file.filename || file.originalname}`,
      latitude: metadata.latitude,
      longitude: metadata.longitude,
      capturedAt: new Date(metadata.capturedAt || Date.now()),
      fileHash: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fileSizeBytes: file.size || 0,
      mimeType: file.mimetype || 'application/octet-stream',
    }));

    await this.prisma.gpsLockedMedia.createMany({ data: mediaRecords });

    return {
      media: mediaRecords.map((m) => ({
        mediaId: null,
        url: m.url,
        type: m.type,
        gpsTagged: true,
        createdAt: m.capturedAt,
      })),
    };
  }

  async submitVisitReport(userId: string, visitId: string, data: {
    propertyCondition: string; occupancyStatus: string; verificationNotes: string;
    isVerified: boolean; endLatitude: number; endLongitude: number;
  }) {
    const investigatorId = await this.getInvestigatorId(userId);
    const visit = await this.prisma.investigatorVisit.findUnique({
      where: { id: visitId },
      include: { assignment: { select: { propertyId: true } } },
    });
    if (!visit) throw new NotFoundException('Visit not found');
    if (visit.investigatorId !== investigatorId) throw new ForbiddenException('Not your visit');
    if (visit.status !== 'in_progress') throw new BadRequestException('Visit is not in progress');

    await this.prisma.investigatorVisit.update({
      where: { id: visitId },
      data: {
        status: 'submitted',
        endLatitude: data.endLatitude,
        endLongitude: data.endLongitude,
        propertyCondition: data.propertyCondition,
        occupancyStatus: data.occupancyStatus,
        verificationNotes: data.verificationNotes,
        isVerified: data.isVerified,
        endTime: new Date(),
      },
    });

    await this.prisma.propertyVerification.create({
      data: {
        propertyId: visit.assignment.propertyId,
        investigatorId,
        assignmentId: visit.assignmentId,
        visitId,
        verificationVersion: 1,
        isLatest: true,
        propertyCondition: data.propertyCondition,
        occupancyStatus: data.occupancyStatus,
        verificationNotes: data.verificationNotes,
        isVerified: data.isVerified,
      },
    });

    await this.prisma.investigatorAssignment.update({
      where: { id: visit.assignmentId },
      data: { status: 'completed', completedAt: new Date() },
    });

    return { visitId, status: 'submitted' };
  }

  async getVisitHistory(userId: string, query: { status?: string; page?: number; limit?: number }) {
    const investigatorId = await this.getInvestigatorId(userId);
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = { investigatorId };
    if (query.status) where.status = query.status;

    const [data, total] = await Promise.all([
      this.prisma.investigatorVisit.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignment: { select: { property: { select: { title: true } } } },
        },
      }),
      this.prisma.investigatorVisit.count({ where }),
    ]);

    return {
      data: data.map((v) => ({
        visitId: v.id,
        assignmentId: v.assignmentId,
        propertyTitle: v.assignment.property.title,
        status: v.status,
        startTime: v.startTime,
        endTime: v.endTime,
        isVerified: v.isVerified,
        createdAt: v.createdAt,
      })),
      total,
      page,
      limit,
    };
  }

  async getVisitDetail(userId: string, visitId: string) {
    const investigatorId = await this.getInvestigatorId(userId);
    const visit = await this.prisma.investigatorVisit.findUnique({
      where: { id: visitId },
      include: {
        assignment: {
          select: { property: { select: { title: true, address: true, city: true, state: true, latitude: true, longitude: true } } },
        },
        media: true,
      },
    });

    if (!visit) throw new NotFoundException('Visit not found');
    if (visit.investigatorId !== investigatorId) throw new ForbiddenException('Not your visit');

    return visit;
  }
}
