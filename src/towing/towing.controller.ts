import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
} from '@nestjs/common';

import { TowingService } from './towing.service.js';

import { CreateTowingRequestDto } from './dto/create-towing.dto.js';
import { UpdateTowingStatusDto } from './dto/update-towing.dto.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorator/role.decorator.js';

@Controller('towing')
export class TowingController {
  constructor(
    private readonly towingService: TowingService,
  ) {}

  // ==========================================
  // PUBLIC PROVIDER ENDPOINTS
  // ==========================================

  @Get('providers')
  findProviders() {
    return this.towingService.findProviders();
  }

  @Get('providers/:id')
  findProvider(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.towingService.findProvider(id);
  }

  // ==========================================
  // CUSTOMER ENDPOINTS
  // ==========================================

  @Post('requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CUSTOMER')
  createRequest(
    @Request() req: any,
    @Body() dto: CreateTowingRequestDto,
  ) {
    return this.towingService.createRequest(
      req.user.userId,
      dto,
    );
  }

  @Get('requests/me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CUSTOMER')
  findMyRequests(@Request() req: any) {
    return this.towingService.findMyRequests(
      req.user.userId,
    );
  }

  @Get('requests/me/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CUSTOMER')
  findMyRequest(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.towingService.findMyRequest(
      req.user.userId,
      id,
    );
  }

  @Patch('requests/:id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CUSTOMER')
  cancelRequest(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.towingService.cancelRequest(
      req.user.userId,
      id,
    );
  }

  // ==========================================
  // TOWING MITRA ENDPOINTS
  // ==========================================

  @Get('provider/requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  findProviderRequests(@Request() req: any) {
    return this.towingService.findProviderRequests(
      req.user.userId,
    );
  }

  @Patch('provider/requests/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  updateRequestStatus(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTowingStatusDto,
  ) {
    return this.towingService.updateRequestStatus(
      req.user.userId,
      id,
      dto,
    );
  }
}