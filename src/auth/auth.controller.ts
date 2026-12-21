import { Controller, Post, Body, UseGuards, Request, HttpCode, HttpStatus, } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LocalAuthGuard } from './local-auth.guard.js';
import { FirebaseLoginDto } from './dto/firebase-login.dto.js';
import { FirebaseRegisterDto } from './dto/firebase-register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register/firebase')
  @HttpCode(HttpStatus.NO_CONTENT)
  async registerWithFirebase(
    @Body() firebaseRegisterDto: FirebaseRegisterDto,
  ): Promise<void> {
    await this.authService.registerWithFirebase(firebaseRegisterDto);
  }

  @Post('login/firebase')
  async loginWithFirebase(@Body() firebaseLoginDto: FirebaseLoginDto) {
    return this.authService.loginWithFirebase(firebaseLoginDto.idToken);
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(@Request() req: any) {
    return this.authService.login(req.user);
  }
}