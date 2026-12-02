import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { HomeModule } from '../home/home.module.js';
import { ListingsController } from './listings.controller.js';
import { ListingsService } from './listings.service.js';

@Module({
  imports: [AuthModule, HomeModule],
  controllers: [ListingsController],
  providers: [ListingsService],
  exports: [ListingsService],
})
export class ListingsModule {}
