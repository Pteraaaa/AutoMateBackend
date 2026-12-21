import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { Prisma, BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { FilterBookingDto } from './dto/filter-booking.dto.js';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    // 1. Check whether the selected car belongs to the user
    const car = await this.prisma.car.findFirst({
      where: {
        id: dto.carId,
        ownerId: userId,
      },
    });

    if (!car) {
      throw new NotFoundException('Car not found or does not belong to you.');
    }

    // 2. Check whether the workshop exists
    const workshop = await this.prisma.workshop.findUnique({
      where: {
        id: dto.workshopId,
      },
    });

    if (!workshop) {
      throw new NotFoundException('Workshop not found.');
    }

    // 3. Check appointment date
    const appointmentDate = new Date(dto.appointmentAt);

    if (appointmentDate <= new Date()) {
      throw new BadRequestException('Appointment date must be in the future.');
    }

    // 4. Find the selected services in this workshop
    const services = await this.prisma.workshopService.findMany({
      where: {
        id: {
          in: dto.serviceIds,
        },
        workshopId: dto.workshopId,
      },
    });

    if (services.length !== dto.serviceIds.length) {
      throw new BadRequestException(
        'One or more selected services are invalid for this workshop.',
      );
    }

    // 5. Calculate total price using Prisma Decimal
    const totalPrice = services.reduce(
      (total, service) => total.add(service.price),
      new Prisma.Decimal(0),
    );

    // 6. Create booking and save the selected service prices
    return this.prisma.booking.create({
      data: {
        appointmentAt: appointmentDate,
        totalPrice,
        notes: dto.notes,
        userId,
        carId: dto.carId,
        workshopId: dto.workshopId,

        services: {
          create: services.map((service) => ({
            workshopServiceId: service.id,
            bookedPrice: service.price,
          })),
        },
      },
      include: {
        car: true,
        workshop: true,
        services: {
          include: {
            workshopService: true,
          },
        },
      },
    });
  }

  async findMyBookings(userId: number, filters: FilterBookingDto) {
    const { status, date, startDate, endDate } = filters;

    const appointmentAt: {
      gte?: Date;
      lt?: Date;
    } = {};

    if (date) {
      const selectedDate = new Date(date);

      const nextDate = new Date(selectedDate);
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);

      appointmentAt.gte = selectedDate;
      appointmentAt.lt = nextDate;
    } else {
      if (startDate) {
        appointmentAt.gte = new Date(startDate);
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setUTCDate(end.getUTCDate() + 1);
        appointmentAt.lt = end;
      }
    }

    return this.prisma.booking.findMany({
      where: {
        userId,

        ...(status ? { status } : {}),

        ...(Object.keys(appointmentAt).length > 0 ? { appointmentAt } : {}),
      },

      include: {
        car: true,
        workshop: true,
        services: {
          include: {
            workshopService: true,
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(userId: number, bookingId: number) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
      include: {
        car: true,
        workshop: true,
        services: {
          include: {
            workshopService: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    return booking;
  }

  async cancel(userId: number, bookingId: number) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.status !== 'PENDING' && booking.status !== 'CONFIRMED') {
      throw new BadRequestException('This booking cannot be cancelled.');
    }

    return this.prisma.booking.update({
      where: {
        id: bookingId,
      },
      data: {
        status: 'CANCELLED',
      },
      include: {
        car: true,
        workshop: true,
        services: {
          include: {
            workshopService: true,
          },
        },
      },
    });
  }
}
