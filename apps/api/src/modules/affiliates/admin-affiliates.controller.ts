import { AffiliatePayoutStatus, AffiliateStatus } from '@ff/database';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';

import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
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
  constructor(private readonly affiliatesService: AffiliatesService) {}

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
