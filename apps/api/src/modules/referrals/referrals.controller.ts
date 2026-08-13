import { Controller, Get, Param, Request, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { ReferralsService } from './referrals.service';

@Controller('referrals')
export class ReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMyReferrals(@Request() req: { user: { id: string; name?: string } }) {
    return this.referralsService.getMyReferrals(req.user.id, req.user.name);
  }

  @Get('validate/:code')
  async validateCode(@Param('code') code: string) {
    return this.referralsService.validateCode(code);
  }
}
