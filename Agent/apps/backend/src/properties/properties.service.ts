import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PropertiesService {
  constructor(private prisma: PrismaService) {}

  async listProperties(query: {
    search?: string; city?: string; type?: string; minPrice?: number; maxPrice?: number;
    status?: string; page?: number; limit?: number; sortBy?: string; sortOrder?: string;
    sellerId?: string;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: any = { deletedAt: null };

    if (query.city) where.city = { contains: query.city, mode: 'insensitive' };
    if (query.type) where.type = query.type;
    if (query.status) where.status = query.status;
    if (query.sellerId) where.sellerId = query.sellerId;
    if (query.minPrice) where.price = { ...where.price, gte: query.minPrice };
    if (query.maxPrice) where.price = { ...where.price, lte: query.maxPrice };
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: any = {};
    orderBy[query.sortBy || 'createdAt'] = query.sortOrder || 'desc';

    const [data, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        select: {
          id: true, title: true, description: true, price: true, reservePrice: true,
          type: true, city: true, state: true, areaSqft: true, bedrooms: true, bathrooms: true,
          status: true, hasVerificationBadge: true, createdAt: true,
          media: { where: { isPrimary: true }, take: 1, select: { id: true, type: true, url: true } },
          sellerId: true,
          auctions: { where: { status: { in: ['active', 'scheduled'] } }, take: 1, select: { id: true, startTime: true, endTime: true } },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      data: data.map(p => ({
        ...p,
        media: p.media.length > 0 ? p.media : [],
        sellerName: 'Property Seller',
        endDate: p.auctions[0]?.endTime || null,
      })),
      total, page, limit,
    };
  }

  async getPropertyDetail(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        media: true,
        documents: { where: { isVerified: true }, select: { id: true, type: true, originalFilename: true, fileSizeBytes: true, mimeType: true, isVerified: true, uploadedAt: true } },
        rera: true,
        verifications: { where: { isLatest: true }, take: 1, orderBy: { verificationVersion: 'desc' } },
        seller: { select: { userId: true, user: { select: { fullName: true } } } },
      },
    });
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  async createProperty(sellerId: string, data: any) {
    const seller = await this.prisma.seller.findUnique({ where: { userId: sellerId } });
    if (!seller) throw new ForbiddenException('User is not a seller');

    const property = await this.prisma.property.create({
      data: {
        sellerId: seller.id,
        title: data.title,
        description: data.description,
        price: data.price,
        reservePrice: data.reservePrice,
        type: data.type,
        city: data.city,
        state: data.state,
        address: data.address,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        areaSqft: data.areaSqft,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        features: data.features || [],
        reraNumber: data.reraNumber,
        status: 'draft',
      },
    });
    return { id: property.id, title: property.title, status: property.status, message: 'Property created' };
  }

  async updateProperty(userId: string, propertyId: string, data: any) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException('Property not found');

    const seller = await this.prisma.seller.findUnique({ where: { userId } });
    if (!seller || property.sellerId !== seller.id) throw new ForbiddenException('Not your property');

    return this.prisma.property.update({ where: { id: propertyId }, data });
  }

  async deleteProperty(userId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException('Property not found');

    const seller = await this.prisma.seller.findUnique({ where: { userId } });
    if (!seller || property.sellerId !== seller.id) throw new ForbiddenException('Not your property');

    // Check if active auction exists
    const activeAuction = await this.prisma.auction.findFirst({
      where: { propertyId, status: { in: ['active', 'scheduled'] } },
    });
    if (activeAuction) throw new BadRequestException('Cannot delete property with active auction');

    await this.prisma.property.update({ where: { id: propertyId }, data: { deletedAt: new Date(), status: 'cancelled' } });
    return { message: 'Property deleted' };
  }

  async verifyProperty(propertyId: string, action: string, rejectionReason?: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException('Property not found');

    const status = action === 'verify' ? 'verified' : 'rejected';
    return this.prisma.property.update({
      where: { id: propertyId },
      data: { status, hasVerificationBadge: action === 'verify' },
    });
  }

  async getPropertyDocuments(propertyId: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException('Property not found');

    // Public endpoint: metadata only, no file URL
    return this.prisma.propertyDocument.findMany({
      where: { propertyId, isVerified: true },
      select: { id: true, type: true, originalFilename: true, fileSizeBytes: true, mimeType: true, isVerified: true, uploadedAt: true },
    });
  }

  async getDocumentSignedUrl(propertyId: string, documentId: string, userId: string) {
    const doc = await this.prisma.propertyDocument.findFirst({
      where: { id: documentId, propertyId },
    });
    if (!doc) throw new NotFoundException('Document not found');

    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new NotFoundException('Property not found');

    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    if (!user) throw new NotFoundException('User not found');

    const isAdmin = user.role?.name === 'admin' || user.role?.name === 'super_admin';

    const seller = await this.prisma.seller.findUnique({ where: { userId } });
    const isOwner = seller && property.sellerId === seller.id;

    // Buyer access: check for deposit or winning bid on related auctions
    let isBuyerWithAccess = false;
    if (!isAdmin && !isOwner) {
      const buyer = await this.prisma.buyer.findUnique({ where: { userId } });
      if (buyer) {
        const hasDeposit = await this.prisma.deposit.findFirst({
          where: {
            buyerId: buyer.id,
            status: 'held',
            auction: { propertyId },
          },
        });
        const hasWon = await this.prisma.bid.findFirst({
          where: {
            buyerId: buyer.id,
            status: 'won',
            auction: { propertyId },
          },
        });
        isBuyerWithAccess = !!hasDeposit || !!hasWon;
      }
    }

    if (!isAdmin && !isOwner && !isBuyerWithAccess) {
      throw new ForbiddenException('You do not have access to this document');
    }

    const expiresIn = 300;
    const signedUrl = `https://${process.env.AWS_S3_BUCKET_NAME || 'bucket'}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/documents/${documentId}?X-Amz-Expires=${expiresIn}&X-Amz-Signature=placeholder`;

    return { signedUrl, expiresIn, documentId };
  }

  async getPropertyVerification(propertyId: string) {
    const verification = await this.prisma.propertyVerification.findFirst({
      where: { propertyId, isLatest: true },
      orderBy: { verificationVersion: 'desc' },
      include: { investigator: { select: { user: { select: { fullName: true } } } } },
    });

    if (!verification) {
      return { propertyId, hasVerificationBadge: false };
    }

    return {
      propertyId,
      hasVerificationBadge: verification.isVerified,
      latestVerificationId: verification.id,
      verificationVersion: verification.verificationVersion,
      propertyCondition: verification.propertyCondition,
      occupancyStatus: verification.occupancyStatus,
      verifiedAt: verification.approvedAt,
      investigatorName: verification.investigator?.user?.fullName || null,
    };
  }
}
