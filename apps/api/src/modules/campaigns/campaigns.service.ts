import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { triggerRevalidation } from '../revalidate-helper';
import { UploadService } from '../upload/upload.service';

@Injectable()
export class CampaignsService {
  private static readonly CACHE_TTL_MS = 5 * 60 * 1000;
  private activeCampaignsCache: { data: any[]; expiresAt: number } | null = null;
  private allCampaignsCache: { data: any[]; expiresAt: number } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  async getAllCampaigns() {
    const now = Date.now();
    if (this.allCampaignsCache && this.allCampaignsCache.expiresAt > now) {
      return this.allCampaignsCache.data;
    }
    const data = await this.prisma.db.campaign.findMany({
      orderBy: { createdAt: 'desc' },
    });
    this.allCampaignsCache = { data, expiresAt: now + CampaignsService.CACHE_TTL_MS };
    return data;
  }

  async getActiveCampaigns() {
    const now = Date.now();
    if (this.activeCampaignsCache && this.activeCampaignsCache.expiresAt > now) {
      return this.activeCampaignsCache.data;
    }
    const data = await this.prisma.db.campaign.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    this.activeCampaignsCache = { data, expiresAt: now + CampaignsService.CACHE_TTL_MS };
    return data;
  }

  async createCampaign(data: {
    title: string;
    mediaUrl: string;
    mediaType?: string;
    linkUrl: string;
    placement: string;
    isActive?: boolean;
  }) {
    const result = await this.prisma.db.campaign.create({
      data: {
        title: data.title,
        mediaUrl: data.mediaUrl,
        mediaType: data.mediaType ?? 'image',
        linkUrl: data.linkUrl,
        placement: data.placement,
        isActive: data.isActive ?? true,
      },
    });
    this.triggerCampaignRevalidations();
    return result;
  }

  async updateCampaign(
    id: string,
    data: {
      title?: string;
      mediaUrl?: string;
      mediaType?: string;
      linkUrl?: string;
      placement?: string;
      isActive?: boolean;
    },
  ) {
    const existing = await this.prisma.db.campaign.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Campaign not found');
    }

    // Clean up old Cloudflare R2 image if mediaUrl is being updated
    if (
      data.mediaUrl !== undefined &&
      data.mediaUrl !== existing.mediaUrl &&
      existing.mediaUrl &&
      existing.mediaUrl.startsWith('http') &&
      !existing.mediaUrl.includes('localhost') &&
      !existing.mediaUrl.includes('127.0.0.1')
    ) {
      try {
        await this.uploadService.deleteFile(existing.mediaUrl);
      } catch (err) {
        console.error('Failed to cleanup old campaign media:', err);
      }
    }

    const result = await this.prisma.db.campaign.update({
      where: { id },
      data,
    });
    this.triggerCampaignRevalidations();
    return result;
  }

  async deleteCampaign(id: string) {
    const existing = await this.prisma.db.campaign.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Campaign not found');
    }

    // Clean up Cloudflare R2 image
    if (
      existing.mediaUrl &&
      existing.mediaUrl.startsWith('http') &&
      !existing.mediaUrl.includes('localhost') &&
      !existing.mediaUrl.includes('127.0.0.1')
    ) {
      try {
        await this.uploadService.deleteFile(existing.mediaUrl);
      } catch (err) {
        console.error('Failed to delete campaign media:', err);
      }
    }

    const result = await this.prisma.db.campaign.delete({
      where: { id },
    });
    this.triggerCampaignRevalidations();
    return result;
  }

  private triggerCampaignRevalidations() {
    this.activeCampaignsCache = null;
    this.allCampaignsCache = null;
    void triggerRevalidation('home-campaigns', '/');
    void triggerRevalidation('catalogue-campaigns', '/products');
    void triggerRevalidation('catalogue-campaigns', '/new-arrivals');
    void triggerRevalidation('catalogue-campaigns', '/sale');
    void triggerRevalidation('catalogue-campaigns', '/snkrs');
    void triggerRevalidation('home-categories', '/categories');
    void triggerRevalidation('home-categories', '/category/men');
    void triggerRevalidation('home-categories', '/category/women');
  }
}
