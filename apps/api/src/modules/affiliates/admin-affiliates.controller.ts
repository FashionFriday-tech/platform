import { AffiliatePayoutStatus, AffiliateStatus } from '@ff/database';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { UploadService } from '../upload/upload.service';
import { AffiliatesService } from './affiliates.service';
import {
  AdminCreateAffiliateDto,
  AdminProcessPayoutDto,
  AdminUpdateAffiliateDto,
  AdminUpdateCommissionDto,
} from './dto/affiliate.dto';

@Controller('admin/affiliates')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminAffiliatesController {
  constructor(
    private readonly affiliatesService: AffiliatesService,
    private readonly uploadService: UploadService,
  ) {}

  @Post('upload-logo')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadLogo(
    @UploadedFile() file: Express.Multer.File,
    @Body('slug') slug?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Please select a logo image.');
    }
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files (PNG, WebP, JPG) are allowed.');
    }
    const safeSlug = (slug || 'partner')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .slice(0, 32);
    const url = await this.uploadService.uploadFile(file, safeSlug, 'affiliates/logos');
    return { url };
  }

  @Get('stats')
  getStats() {
    return this.affiliatesService.adminGetStats();
  }

  @Get('analytics')
  getAnalytics() {
    return this.affiliatesService.adminGetAnalytics();
  }

  @Patch('commissions/:id')
  updateCommission(@Param('id') id: string, @Body() dto: AdminUpdateCommissionDto) {
    return this.affiliatesService.adminUpdateCommission(id, dto);
  }

  @Get('payouts')
  listPayouts(@Query('status') status?: AffiliatePayoutStatus) {
    return this.affiliatesService.adminListPayouts(status);
  }

  @Patch('payouts/:id')
  processPayout(
    @Param('id') id: string,
    @Request() req: { user: { id: string } },
    @Body() dto: AdminProcessPayoutDto,
  ) {
    return this.affiliatesService.adminProcessPayout(id, req.user.id, dto);
  }

  @Get()
  list(
    @Query('status') status?: AffiliateStatus,
    @Query('search') search?: string,
  ) {
    return this.affiliatesService.adminList(status, search);
  }

  @Get(':id')
  getDetail(@Param('id') id: string) {
    return this.affiliatesService.adminGetDetail(id);
  }

  @Post()
  create(@Body() dto: AdminCreateAffiliateDto) {
    return this.affiliatesService.adminCreate(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: AdminUpdateAffiliateDto) {
    return this.affiliatesService.adminUpdate(id, dto);
  }
}
