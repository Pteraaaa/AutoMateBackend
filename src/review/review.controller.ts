import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';

import { ReviewsService } from './review.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // Submit a review (customers only)
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Request() req: any, @Body() dto: CreateReviewDto) {
    if (req.user.role !== 'CUSTOMER') {
      throw new ForbiddenException('Only customers can submit reviews.');
    }

    return this.reviewsService.create(req.user.userId, dto);
  }

  // Get reviews for a workshop (public)
  @Get('workshop/:id')
  findByWorkshop(@Param('id', ParseIntPipe) id: number) {
    return this.reviewsService.findByWorkshop(id);
  }

  // Check the review for one of the customer's bookings
  @Get('booking/:id')
  @UseGuards(JwtAuthGuard)
  findByBooking(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    if (req.user.role !== 'CUSTOMER') {
      throw new ForbiddenException('Only customers can access this endpoint.');
    }

    return this.reviewsService.findByBooking(req.user.userId, id);
  }

  // Get reviews submitted by the logged-in customer
  @Get('me')
  @UseGuards(JwtAuthGuard)
  findMine(@Request() req: any) {
    if (req.user.role !== 'CUSTOMER') {
      throw new ForbiddenException('Only customers can access this endpoint.');
    }

    return this.reviewsService.findMine(req.user.userId);
  }
}
