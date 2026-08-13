import { Module } from '@nestjs/common';

import { ReferralsController } from './referrals.controller';
import { ReferralsService } from './referrals.service';
import { ReferralsReleaseWorker } from './referrals-release.worker';

@Module({
  controllers: [ReferralsController],
  providers: [ReferralsService, ReferralsReleaseWorker],
  exports: [ReferralsService],
})
export class ReferralsModule {}
