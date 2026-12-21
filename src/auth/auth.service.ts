import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { FirebaseAdminService } from './firebase-admin.service.js';
import { FirebaseRegisterDto } from './dto/firebase-register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private firebaseAdminService: FirebaseAdminService,
  ) {}

  async registerWithFirebase(firebaseRegisterDto: FirebaseRegisterDto) {
    let decodedToken;

    try {
      decodedToken = await this.firebaseAdminService.verifyIdToken(
        firebaseRegisterDto.idToken,
      );
    } catch {
      throw new UnauthorizedException('Invalid Firebase ID token');
    }

    const phoneNumber = decodedToken.phone_number;

    if (!phoneNumber) {
      throw new UnauthorizedException(
        'Firebase account has no verified phone number',
      );
    }

    const existingEmail = await this.usersService.findUserByEmail(
      firebaseRegisterDto.email,
    );

    if (existingEmail) {
      throw new ConflictException('Email already exists');
    }

    const existingPhone =
      await this.usersService.findUserByPhoneNumber(phoneNumber);

    if (existingPhone) {
      throw new ConflictException('Phone number already registered');
    }

    const hashedPassword = await bcrypt.hash(firebaseRegisterDto.password, 10);
    try {
      return await this.usersService.createUser({
        name: firebaseRegisterDto.name,
        email: firebaseRegisterDto.email,
        password: hashedPassword,
        phoneNumber,
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email or phone number already registered');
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
    console.log('LOGIN USER:', user);

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async loginWithFirebase(idToken: string) {
    let decodedToken;

    try {
      decodedToken = await this.firebaseAdminService.verifyIdToken(idToken);
    } catch {
      throw new UnauthorizedException('Invalid Firebase ID token');
    }

    const phoneNumber = decodedToken.phone_number;

    if (!phoneNumber) {
      throw new UnauthorizedException(
        'Firebase account has no verified phone number',
      );
    }

    const user = await this.usersService.findUserByPhoneNumber(phoneNumber);

    if (!user) {
      throw new UnauthorizedException(
        'No AutoMate account is registered with this phone number',
      );
    }

    return this.login(user);
  }
}
