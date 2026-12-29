import { Body, Controller, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { AffiliatesService } from './affiliates.service';
import {
  ApplyAffiliateDto,
  RequestAffiliatePayoutDto,
  UpdateMyAffiliateDto,
} from './dto/affiliate.dto';

@Controller('affiliates')
export class AffiliatesController {
  constructor(private readonly affiliatesService: AffiliatesService) {}

  @Get('resolve/:slug')
  async resolveSlug(@Param('slug') slug: string) {
    const partner = await this.affiliatesService.resolveBySlug(slug);
    return { valid: Boolean(partner), partner };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMyDashboard(@Request() req: { user: { id: string } }) {
    return this.affiliatesService.getMyDashboard(req.user.id);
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
