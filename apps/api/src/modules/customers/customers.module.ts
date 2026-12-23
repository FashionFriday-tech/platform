import { Module } from '@nestjs/common';

import { PrismaModule } from '../../database/prisma.module';
import { PromosModule } from '../promos/promos.module';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';

@Module({
  imports: [PrismaModule, PromosModule],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
