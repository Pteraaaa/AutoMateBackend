import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
} from '@nestjs/common';

import { CarsService } from './cars.service.js';
import { CreateCarDto } from './dto/create-car.dto.js';
import { UpdateCarDto } from './dto/update-car.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('cars')
@UseGuards(JwtAuthGuard)
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  @Post()
  create(@Request() req: any, @Body() dto: CreateCarDto) {
    return this.carsService.create(req.user.userId, dto);
  }

  @Get('my')
  findMine(@Request() req: any) {
    return this.carsService.findMine(req.user.userId);
  }

  @Get(':id')
  findOne(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.carsService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCarDto,
  ) {
    return this.carsService.update(id, req.user.userId, dto);
  }

  @Delete(':id')
  remove(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.carsService.remove(id, req.user.userId);
  }
}
