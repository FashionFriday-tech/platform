import { Module } from '@nestjs/common';

import { AdminAffiliatesController } from './admin-affiliates.controller';
import { AffiliatesController } from './affiliates.controller';
import { AffiliatesService } from './affiliates.service';
import { AffiliatesReleaseWorker } from './affiliates-release.worker';

@Module({
  controllers: [AffiliatesController, AdminAffiliatesController],
  providers: [AffiliatesService, AffiliatesReleaseWorker],
  exports: [AffiliatesService],
})
export class AffiliatesModule {}
