import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
  Query,
  ParseEnumPipe,
} from '@nestjs/common';

import { BookingStatus } from '@prisma/client';

import { WorkshopsService } from './workshops.service.js';

import { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import { FilterWorkshopDto } from './dto/filter-workshop.dto.js';

import { CreateWorkshopServiceDto } from './dto/create-workshop-service.dto.js';
import { UpdateWorkshopServiceDto } from './dto/update-workshop-service.dto.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorator/role.decorator.js';
import { FilterBookingDto } from '../bookings/dto/filter-booking.dto.js';

@Controller('workshops')
export class WorkshopsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  // =====================================
  // WORKSHOP OWNER PROFILE
  // =====================================

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  getMyWorkshop(@Req() req: any) {
    return this.workshopsService.findMyWorkshop(req.user.userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  updateMyWorkshop(@Req() req: any, @Body() dto: UpdateWorkshopDto) {
    return this.workshopsService.updateMyWorkshop(req.user.userId, dto);
  }

  // =====================================
  // WORKSHOP SERVICES
  // =====================================

  @Get('me/services')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  getMyServices(@Req() req: any) {
    return this.workshopsService.findMyServices(req.user.userId);
  }

  @Post('me/services')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  createMyService(@Req() req: any, @Body() dto: CreateWorkshopServiceDto) {
    return this.workshopsService.createMyService(req.user.userId, dto);
  }

  @Patch('me/services/:serviceId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  updateMyService(
    @Req() req: any,
    @Param('serviceId', ParseIntPipe) serviceId: number,
    @Body() dto: UpdateWorkshopServiceDto,
  ) {
    return this.workshopsService.updateMyService(
      req.user.userId,
      serviceId,
      dto,
    );
  }

  @Patch('me/services/:serviceId/delete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  deleteMyService(
    @Req() req: any,
    @Param('serviceId', ParseIntPipe) serviceId: number,
  ) {
    return this.workshopsService.removeMyService(req.user.userId, serviceId);
  }

  // =====================================
  // WORKSHOP BOOKINGS
  // =====================================

  @Get('me/bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  getMyBookings(@Req() req: any, @Query() filters: FilterBookingDto) {
    return this.workshopsService.findMyBookings(req.user.userId, filters);
  }

  @Get('me/bookings/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  getMyBooking(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.findMyBooking(req.user.userId, id);
  }

  @Patch('me/bookings/:id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  confirmBooking(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.confirmBooking(req.user.userId, id);
  }

  @Patch('me/bookings/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  rejectBooking(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.rejectBooking(req.user.userId, id);
  }

  @Patch('me/bookings/:id/start')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  startBooking(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.startBooking(req.user.userId, id);
  }

  @Patch('me/bookings/:id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  completeBooking(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.completeBooking(req.user.userId, id);
  }

  // =====================================
  // PUBLIC WORKSHOP DISCOVERY
  // =====================================

  @Get()
  findAll(@Query() filters: FilterWorkshopDto) {
    return this.workshopsService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.findOne(id);
  }

  @Get(':id/services')
  findServices(@Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.findServices(id);
  }

  // =====================================
  // WORKSHOP REGISTRATION
  // =====================================

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  create(@Req() req: any, @Body() dto: CreateWorkshopDto) {
    return this.workshopsService.create(req.user.userId, dto);
  }
}
