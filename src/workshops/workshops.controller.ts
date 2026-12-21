import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { WorkshopsService } from './workshops.service.js';
import { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import { CreateWorkshopServiceDto } from './dto/create-workshop-service.dto.js';
import { UpdateWorkshopServiceDto } from './dto/update-workshop-service.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorator/role.decorator.js';

@Controller('workshops')
export class WorkshopsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WORKSHOP')
  create(@Req() req: any, @Body() dto: CreateWorkshopDto) {
    return this.workshopsService.create(req.user.userId, dto);
  }

  @Get()
  findAll() {
    return this.workshopsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateWorkshopDto: UpdateWorkshopDto,
  ) {
    return this.workshopsService.update(id, updateWorkshopDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.remove(id);
  }

  @Post(':id/services')
  createService(
    @Param('id', ParseIntPipe) id: number,
    @Body() createDto: CreateWorkshopServiceDto,
  ) {
    return this.workshopsService.createService(id, createDto);
  }

  @Get(':id/services')
  findServices(@Param('id', ParseIntPipe) id: number) {
    return this.workshopsService.findServices(id);
  }

  @Patch(':id/services/:serviceId')
  updateService(
    @Param('id', ParseIntPipe) id: number,
    @Param('serviceId', ParseIntPipe) serviceId: number,
    @Body() updateDto: UpdateWorkshopServiceDto,
  ) {
    return this.workshopsService.updateService(id, serviceId, updateDto);
  }

  @Delete(':id/services/:serviceId')
  removeService(
    @Param('id', ParseIntPipe) id: number,
    @Param('serviceId', ParseIntPipe) serviceId: number,
  ) {
    return this.workshopsService.removeService(id, serviceId);
  }
}
