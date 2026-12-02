import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { HomeActivityService } from './home-activity.service.js';
import { HomeAdminController } from './home-admin.controller.js';
import { HomeController } from './home.controller.js';
import { HomeService } from './home.service.js';

@Module({
  imports: [AuthModule],
  controllers: [HomeController, HomeAdminController],
  providers: [HomeService, HomeActivityService],
  exports: [HomeActivityService],
})
export class HomeModule {}
