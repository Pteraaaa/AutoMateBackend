import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MitraController } from './mitra.controller.js';
import { MitraService } from './mitra.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [MitraController],
  providers: [MitraService],
})
export class MitraModule {}
