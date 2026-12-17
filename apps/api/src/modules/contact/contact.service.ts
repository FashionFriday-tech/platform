import type { CreateContactInquiry } from '@ff/schemas';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ContactService {
  constructor(private readonly prisma: PrismaService) {}

  async createInquiry(dto: CreateContactInquiry) {
    const cleanWebsiteUrl = dto.websiteUrl?.trim() ? dto.websiteUrl.trim() : null;

    return this.prisma.db.contactInquiry.create({
      data: {
        inquiryType: dto.inquiryType,
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        websiteUrl: cleanWebsiteUrl,
        message: dto.message.trim(),
      },
    });
  }

  async getAllInquiries(limit = 50, offset = 0) {
    const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 100) : 50;
    const safeOffset = Number.isFinite(offset) ? Math.max(offset, 0) : 0;

    return this.prisma.db.contactInquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
      skip: safeOffset,
    });
  }
}
