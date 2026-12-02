import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AdminRoommatesController,
  RoommatesController,
} from './roommates.controller.js';
import { RoommatesService } from './roommates.service.js';

@Module({
  imports: [AuthModule],
  controllers: [RoommatesController, AdminRoommatesController],
  providers: [RoommatesService],
  exports: [RoommatesService],
})
export class RoommatesModule {}
