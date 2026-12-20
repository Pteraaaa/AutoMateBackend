import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCarDto } from './dto/create-car.dto.js';
import { UpdateCarDto } from './dto/update-car.dto.js';

@Injectable()
export class CarsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateCarDto) {
    try {
      return await this.prisma.car.create({
        data: {
          ...dto,
          ownerId: userId,
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This license plate is already registered.',
        );
      }

      throw error;
    }
  }

  // Get all cars belonging to the logged-in user
  async findMine(userId: number) {
    return this.prisma.car.findMany({
      where: {
        ownerId: userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Get one car, provided it belongs to the user
  async findOne(id: number, userId: number) {
    const car = await this.prisma.car.findFirst({
      where: {
        id,
        ownerId: userId,
      },
    });

    if (!car) {
      throw new NotFoundException('Car not found.');
    }

    return car;
  }

  // Update a car
  async update(id: number, userId: number, dto: UpdateCarDto) {
    const result = await this.prisma.car.updateMany({
      where: {
        id,
        ownerId: userId,
      },
      data: dto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Car not found.');
    }

    return this.findOne(id, userId);
  }

  // Delete a car
  async remove(id: number, userId: number) {
    const car = await this.prisma.car.findFirst({
      where: {
        id,
        ownerId: userId,
      },
      include: {
        _count: {
          select: {
            bookings: true,
          },
        },
      },
    });

    if (!car) {
      throw new NotFoundException('Car not found.');
    }

    if (car._count.bookings > 0) {
      throw new ConflictException(
        'Cannot delete a car that has existing bookings.',
      );
    }

    await this.prisma.car.delete({
      where: {
        id: car.id,
      },
    });

    return {
      message: 'Car deleted successfully.',
    };
  }
}
