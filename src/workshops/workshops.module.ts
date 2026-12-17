import { Module } from '@nestjs/common';
import { WorkshopsService } from './workshops.service.js';
import { WorkshopsController } from './workshops.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [WorkshopsController],
  providers: [WorkshopsService],
})
export class WorkshopsModule {}
