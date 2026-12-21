import { ConflictException, Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existingEmail = await this.usersService.findUserByEmail(
      registerDto.email,
    );

    if (existingEmail) {
      throw new ConflictException('Email already exists');
    }

    const existingPhone = await this.usersService.findUserByPhoneNumber(
      registerDto.phoneNumber,
    );

    if (existingPhone) {
      throw new ConflictException('Phone number already registered');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    try {
      const user = await this.usersService.createUser({
        name: registerDto.name,
        email: registerDto.email,
        phoneNumber: registerDto.phoneNumber,
        password: hashedPassword,
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        createdAt: user.createdAt,
      };
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Email or phone number already registered',
        );
      }

      throw error;
    }
  }

  async validateUser(email: string, pass: string) {
    const user = await this.usersService.findUserWithCredentialByEmail(email);

    if (!user || !user.credential) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(
      pass,
      user.credential.password,
    );

    if (!isPasswordValid) {
      return null;
    }

    const { credential, ...userData } = user;

    return userData;
  }

  async login(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      role: user.role,
    };
  }
}
