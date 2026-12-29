import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { PrismaModule } from './database/prisma.module';
import { AddressesModule } from './modules/addresses/addresses.module';
import { AffiliatesModule } from './modules/affiliates/affiliates.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuthModule } from './modules/auth/auth.module';
import { BrandsModule } from './modules/brands/brands.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { CartModule } from './modules/cart/cart.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CollectionsModule } from './modules/collections/collections.module';
import { ColorsModule } from './modules/colors/colors.module';
import { ContactModule } from './modules/contact/contact.module';
import { CustomersModule } from './modules/customers/customers.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { FaqModule } from './modules/faq/faq.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { MetricsCacheModule } from './modules/metrics-cache/metrics-cache.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductRequestsModule } from './modules/product-requests/product-requests.module';
import { ProductsModule } from './modules/products/products.module';
import { PromosModule } from './modules/promos/promos.module';
import { QualitiesModule } from './modules/qualities/qualities.module';
import { ReferralsModule } from './modules/referrals/referrals.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { SearchLogsModule } from './modules/search-logs/search-logs.module';
import { SellersModule } from './modules/sellers/sellers.module';
import { TeamModule } from './modules/team/team.module';
import { UploadModule } from './modules/upload/upload.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { WhatsAppModule } from './modules/whatsapp/whatsapp.module';
import { WhatsAppReviewsModule } from './modules/whatsapp-reviews/whatsapp-reviews.module';
import { WishlistModule } from './modules/wishlist/wishlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env', 'apps/api/.env', 'apps/api/.env.local', '../../.env'],
    }),
    PrismaModule,
    AuthModule,
    AddressesModule,
    AffiliatesModule,
    BrandsModule,
    CollectionsModule,
    ColorsModule,
    ProductsModule,
    CategoriesModule,
    UploadModule,
    WalletModule,
    ReviewsModule,
    CampaignsModule,
    WhatsAppReviewsModule,
    WhatsAppModule,
    ProductRequestsModule,
    ProductsModule,
    PromosModule,
    QualitiesModule,
    FeedbackModule,
    ContactModule,
    MetricsCacheModule,
    CustomersModule,
    FaqModule,
    WishlistModule,
    CartModule,
    NotificationsModule,
    OrdersModule,
    PaymentsModule,
    ReferralsModule,
    SellersModule,
    SearchLogsModule,
    TeamModule,
    DashboardModule,
    AnalyticsModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
