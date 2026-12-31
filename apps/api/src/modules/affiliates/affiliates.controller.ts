import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Request,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import sharp from 'sharp';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { UploadService } from '../upload/upload.service';
import { AffiliatesService } from './affiliates.service';
import {
  ApplyAffiliateDto,
  RequestAffiliatePayoutDto,
  UpdateMyAffiliateDto,
} from './dto/affiliate.dto';

@Controller('affiliates')
export class AffiliatesController {
  constructor(
    private readonly affiliatesService: AffiliatesService,
    private readonly uploadService: UploadService,
  ) {}

  @Get('resolve/:slug')
  async resolveSlug(@Param('slug') slug: string) {
    const partner = await this.affiliatesService.resolveBySlug(slug);
    return { valid: Boolean(partner), partner };
  }

  @Post('track-visit')
  async trackVisit(
    @Request() req: { headers?: Record<string, string | string[] | undefined> },
    @Body() body: { slug?: string; isUnique?: boolean },
  ) {
    if (!body?.slug) {
      return { ok: false };
    }
    const rawUa = req.headers?.['user-agent'];
    const ua = Array.isArray(rawUa) ? rawUa[0] : rawUa;
    return this.affiliatesService.recordVisit(body.slug, Boolean(body.isUnique), ua);
  }

  @Get('og-logo/:slug')
  async getOgLogo(@Param('slug') slug: string, @Res() res: Response) {
    const partner = await this.affiliatesService.resolveBySlug(slug);
    if (!partner || partner.logoType !== 'IMAGE' || !partner.logoImageUrl) {
      throw new NotFoundException('Partner logo image not found');
    }

    const upstream = await fetch(partner.logoImageUrl, {
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) {
      throw new NotFoundException('Could not fetch partner logo image');
    }

    const inputBuffer = Buffer.from(await upstream.arrayBuffer());
    const pngBuffer = await sharp(inputBuffer)
      .resize({ width: 900, height: 420, fit: 'inside', withoutEnlargement: false })
      .png()
      .toBuffer();

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    res.send(pngBuffer);
  }

  @Get('check-slug/:slug')
  async checkSlug(@Param('slug') slug: string) {
    return this.affiliatesService.checkSlugAvailability(slug);
  }

  @Get('check-my-slug/:slug')
  @UseGuards(JwtAuthGuard)
  async checkMySlug(
    @Request() req: { user: { id: string } },
    @Param('slug') slug: string,
  ) {
    return this.affiliatesService.checkSlugAvailability(slug, req.user.id);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMyDashboard(@Request() req: { user: { id: string } }) {
    return this.affiliatesService.getMyDashboard(req.user.id);
  }

  @Post('upload-logo')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadLogo(
    @Request() req: { user: { id: string } },
    @UploadedFile() file: Express.Multer.File,
    @Body('slug') slug?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Please select a logo image.');
    }
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files (PNG, WebP, JPG) are allowed.');
    }
    const safeSlug = (slug || req.user.id.slice(0, 8))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .slice(0, 32);
    const url = await this.uploadService.uploadFile(file, safeSlug, 'affiliates/logos');
    return { url };
  }

  @Post('apply')
  @UseGuards(JwtAuthGuard)
  async apply(
    @Request() req: { user: { id: string } },
    @Body() dto: ApplyAffiliateDto,
  ) {
    return this.affiliatesService.apply(req.user.id, dto);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  async updateMyProfile(
    @Request() req: { user: { id: string } },
    @Body() dto: UpdateMyAffiliateDto,
  ) {
    return this.affiliatesService.updateMyProfile(req.user.id, dto);
  }

  @Post('payouts')
  @UseGuards(JwtAuthGuard)
  async requestPayout(
    @Request() req: { user: { id: string } },
    @Body() dto: RequestAffiliatePayoutDto,
  ) {
    return this.affiliatesService.requestPayout(req.user.id, dto);
  }
}
