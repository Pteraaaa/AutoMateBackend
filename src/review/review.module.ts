import { Module } from '@nestjs/common';
import { ReviewsService } from './review.service.js';
import { ReviewsController } from './review.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';


@Module({
  imports: [PrismaModule],
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewModule {}
