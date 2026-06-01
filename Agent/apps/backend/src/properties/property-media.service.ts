import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PropertyMediaService {
  constructor(private prisma: PrismaService) {}

  async uploadMedia(propertyId: string, userId: string, files: any[], type: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException('Property not found');

    const mediaItems = [];
    for (const file of files) {
      // Placeholder — in production, upload to S3 and store the URL
      const media = await this.prisma.propertyMedia.create({
        data: {
          propertyId,
          type,
          url: file.url || `https://placeholder.s3.ap-south-1.amazonaws.com/${propertyId}/${Date.now()}`,
          uploadedBy: userId,
          uploadSource: 'seller',
        },
      });
      mediaItems.push(media);
    }

    return { media: mediaItems };
  }

  async deleteMedia(propertyId: string, mediaId: string, userId: string) {
    const media = await this.prisma.propertyMedia.findFirst({ where: { id: mediaId, propertyId } });
    if (!media) throw new NotFoundException('Media not found');
    await this.prisma.propertyMedia.delete({ where: { id: mediaId } });
    return { message: 'Media deleted' };
  }

  async get360Tour(propertyId: string) {
    const media = await this.prisma.propertyMedia.findFirst({
      where: { propertyId, type: 'tour_360' },
      orderBy: { createdAt: 'desc' },
    });
    if (!media) return { tourUrl: null, createdAt: null, verifiedByInvestigator: false };
    return {
      tourUrl: media.url,
      createdAt: media.createdAt,
      verifiedByInvestigator: media.gpsLocked || false,
    };
  }
}
