import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

export type User = any;

@Injectable()
export class UsersService {
  constructor(private readonly prismaService: PrismaService) {}

  async createUser(createUserDto: CreateUserDto) {
    return this.prismaService.user.create({
      data: {
        name: createUserDto.name,
        email: createUserDto.email,
        phoneNumber: createUserDto.phoneNumber,
        credential: {
          create: {
            password: createUserDto.password,
          },
        },
      },
    });
  }

  async findUserByEmail(email: string) {
    return this.prismaService.user.findUnique({
      where: {
        email: email,
      },
    });
  }

  async findUserByPhoneNumber(phoneNumber: string) {
    return this.prismaService.user.findUnique({
      where: {
        phoneNumber,
      },
    });
  }

  async findUserWithCredentialByEmail(email: string) {
    return this.prismaService.user.findUnique({
      where: {
        email: email,
      },
      include: {
        credential: true,
      },
    });
  }

  async findUserProfileById(userId: number) {
    return this.prismaService.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        role: true,
        cars: {
          orderBy: {
            createdAt: 'desc',
          },
          select: {
            id: true,
            brand: true,
            model: true,
            year: true,
            licensePlate: true,
            transmission: true,
            fuelType: true,
          },
        },
      },
    });
  }

  async updateProfile(userId: number, updateProfileDto: UpdateProfileDto) {
    return this.prismaService.user.update({
      where: {
        id: userId,
      },
      data: {
        ...updateProfileDto,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        role: true,
      },
    });
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
