import { Module } from '@nestjs/common';

import { TowingController } from './towing.controller.js';
import { TowingService } from './towing.service.js';

import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [TowingController],
  providers: [TowingService],
  exports: [TowingService],
})
export class TowingModule {}