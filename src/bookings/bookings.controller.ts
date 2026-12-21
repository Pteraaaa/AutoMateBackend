import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';

import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { FilterBookingDto } from './dto/filter-booking.dto.js';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  create(@Request() req: any, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(req.user.userId, dto);
  }

  @Get('my')
  findMyBookings(@Request() req: any, @Query() filters: FilterBookingDto) {
    return this.bookingsService.findMyBookings(req.user.userId, filters);
  }

  @Get(':id')
  findOne(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.findOne(req.user.userId, id);
  }

  @Patch(':id/cancel')
  cancel(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.cancel(req.user.userId, id);
  }
}
