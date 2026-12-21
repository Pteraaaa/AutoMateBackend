import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { MitraLoginDto } from './dto/mitra-login.dto.js';
import { MitraService } from './mitra.service.js';

@Controller('mitra')
export class MitraController {
  constructor(private readonly mitra: MitraService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: MitraLoginDto) {
    return this.mitra.login(dto.partnerId, dto.password);
  }
}
