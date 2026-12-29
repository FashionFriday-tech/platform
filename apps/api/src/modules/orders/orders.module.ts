import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AffiliatesModule } from '../affiliates/affiliates.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PromosModule } from '../promos/promos.module';
import { ReferralsModule } from '../referrals/referrals.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrdersReconciliationWorker } from './services/orders-reconciliation.worker';
import { RazorpayService } from './services/razorpay.service';

@Module({
  imports: [ConfigModule, AffiliatesModule, NotificationsModule, PromosModule, ReferralsModule],
  controllers: [OrdersController],
  providers: [OrdersService, RazorpayService, OrdersReconciliationWorker],
  exports: [OrdersService, RazorpayService, OrdersReconciliationWorker],
})
export class OrdersModule {}
