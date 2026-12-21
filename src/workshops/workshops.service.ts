import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import { CreateWorkshopServiceDto } from './dto/create-workshop-service.dto.js';
import type { WorkshopServiceType } from './dto/create-workshop-service.dto.js';
import { UpdateWorkshopServiceDto } from './dto/update-workshop-service.dto.js';
import { FilterWorkshopDto } from './dto/filter-workshop.dto.js';
import { BookingStatus } from '@prisma/client';
import { FilterBookingDto } from '../bookings/dto/filter-booking.dto.js';

@Injectable()
export class WorkshopsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly bookingInclude = {
    user: {
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
      },
    },
    car: true,
    services: {
      include: {
        workshopService: true,
      },
    },
  };

  // Retrieve all workshops and their services

  async findAll(filters: FilterWorkshopDto) {
    const {
      search,
      location,
      service,
      minRating,
      latitude,
      longitude,
      radiusKm,
      sortBy = 'name',
      order = 'asc',
    } = filters;

    // Latitude and longitude must be provided together.
    if ((latitude === undefined) !== (longitude === undefined)) {
      throw new BadRequestException(
        'Both latitude and longitude are required.',
      );
    }

    const userLatitude = latitude !== undefined ? Number(latitude) : undefined;

    const userLongitude =
      longitude !== undefined ? Number(longitude) : undefined;

    const radius = radiusKm !== undefined ? Number(radiusKm) : undefined;

    // Validate coordinate ranges.
    if (
      userLatitude !== undefined &&
      (userLatitude < -90 || userLatitude > 90)
    ) {
      throw new BadRequestException('Invalid latitude.');
    }

    if (
      userLongitude !== undefined &&
      (userLongitude < -180 || userLongitude > 180)
    ) {
      throw new BadRequestException('Invalid longitude.');
    }

    if (radius !== undefined && radius <= 0) {
      throw new BadRequestException('radiusKm must be greater than zero.');
    }

    // Keep your existing workshop filters.
    const workshops = await this.prisma.workshop.findMany({
      where: {
        AND: [
          search
            ? {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              }
            : {},

          location
            ? {
                address: {
                  contains: location,
                  mode: 'insensitive',
                },
              }
            : {},

          service
            ? {
                services: {
                  some: {
                    service: service as any,
                  },
                },
              }
            : {},

          minRating !== undefined
            ? {
                rating: {
                  gte: Number(minRating),
                },
              }
            : {},
        ],
      },
      include: {
        services: true,
      },
      ...(userLatitude === undefined
        ? {
            orderBy: {
              [sortBy]: order,
            },
          }
        : {}),
    });

    // If no customer location was provided,
    // preserve the original workshop listing behavior.
    if (userLatitude === undefined || userLongitude === undefined) {
      return workshops;
    }

    // Calculate distance using the Haversine formula.
    const toRadians = (degrees: number) => degrees * (Math.PI / 180);

    const calculateDistance = (
      workshopLatitude: number,
      workshopLongitude: number,
    ) => {
      const earthRadiusKm = 6371;

      const lat1 = toRadians(userLatitude);
      const lat2 = toRadians(workshopLatitude);

      const deltaLat = toRadians(workshopLatitude - userLatitude);

      const deltaLon = toRadians(workshopLongitude - userLongitude);

      const a =
        Math.sin(deltaLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      return earthRadiusKm * c;
    };

    // Add distance to each workshop.
    const workshopsWithDistance = workshops.map((workshop) => {
      const distanceKm = calculateDistance(
        workshop.latitude,
        workshop.longitude,
      );

      return {
        ...workshop,
        distanceKm: Number(distanceKm.toFixed(2)),
      };
    });

    // Apply optional radius filter.
    const filteredWorkshops =
      radius !== undefined
        ? workshopsWithDistance.filter(
            (workshop) => workshop.distanceKm <= radius,
          )
        : workshopsWithDistance;

    // Nearest workshops first.
    return filteredWorkshops.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  // Retrieve one workshop by ID
  async findOne(id: number) {
    const workshop = await this.prisma.workshop.findUnique({
      where: {
        id,
      },
      include: {
        services: true,
      },
    });

    if (!workshop) {
      throw new NotFoundException(`Workshop with ID ${id} not found`);
    }

    return workshop;
  }

  // Remaining CRUD operations will be implemented next

  async create(ownerId: number, dto: CreateWorkshopDto) {
    const existingWorkshop = await this.prisma.workshop.findUnique({
      where: {
        ownerId,
      },
    });

    if (existingWorkshop) {
      throw new ConflictException('You already have a registered workshop.');
    }

    return this.prisma.workshop.create({
      data: {
        name: dto.name,
        phoneNumber: dto.phoneNumber,
        address: dto.address,
        latitude: dto.latitude,
        longitude: dto.longitude,
        description: dto.description,
        rating: dto.rating,

        owner: {
          connect: {
            id: ownerId,
          },
        },
      },
      include: {
        services: true,
      },
    });
  }

  async update(id: number, updateWorkshopDto: UpdateWorkshopDto) {
    await this.findOne(id);

    return this.prisma.workshop.update({
      where: {
        id,
      },
      data: {
        ...updateWorkshopDto,
      },
      include: {
        services: true,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    try {
      return await this.prisma.workshop.delete({
        where: {
          id,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Cannot delete this workshop because it has existing bookings.',
        );
      }

      throw error;
    }
  }

  async createService(workshopId: number, createDto: CreateWorkshopServiceDto) {
    await this.findOne(workshopId);

    try {
      return await this.prisma.workshopService.create({
        data: {
          service: createDto.service as WorkshopServiceType,
          price: createDto.price,
          duration: createDto.duration,
          workshopId,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This service already exists in this workshop.',
        );
      }

      throw error;
    }
  }

  async findServices(workshopId: number) {
    await this.findOne(workshopId);

    return this.prisma.workshopService.findMany({
      where: {
        workshopId,
      },
      orderBy: {
        service: 'asc',
      },
    });
  }

  async updateService(
    workshopId: number,
    serviceId: number,
    updateDto: UpdateWorkshopServiceDto,
  ) {
    await this.findOne(workshopId);

    const workshopService = await this.prisma.workshopService.findFirst({
      where: {
        id: serviceId,
        workshopId,
      },
    });

    if (!workshopService) {
      throw new NotFoundException(
        `Service with ID ${serviceId} not found in workshop ${workshopId}`,
      );
    }

    return this.prisma.workshopService.update({
      where: {
        id: serviceId,
      },
      data: {
        ...updateDto,
      },
    });
  }

  async removeService(workshopId: number, serviceId: number) {
    await this.findOne(workshopId);

    const workshopService = await this.prisma.workshopService.findFirst({
      where: {
        id: serviceId,
        workshopId,
      },
    });

    if (!workshopService) {
      throw new NotFoundException(
        `Service with ID ${serviceId} not found in workshop ${workshopId}`,
      );
    }

    try {
      return await this.prisma.workshopService.delete({
        where: {
          id: serviceId,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Cannot delete this service because it is associated with existing bookings.',
        );
      }

      throw error;
    }
  }

  async findMyWorkshop(userId: number) {
    const workshop = await this.prisma.workshop.findUnique({
      where: {
        ownerId: userId,
      },
      include: {
        services: true,
      },
    });

    if (!workshop) {
      throw new NotFoundException('You have not registered a workshop yet.');
    }

    return workshop;
  }

  async updateMyWorkshop(userId: number, dto: UpdateWorkshopDto) {
    const workshop = await this.findMyWorkshop(userId);

    return this.prisma.workshop.update({
      where: {
        id: workshop.id,
      },
      data: dto,
      include: {
        services: true,
      },
    });
  }

  async createMyService(userId: number, dto: CreateWorkshopServiceDto) {
    const workshop = await this.findMyWorkshop(userId);

    try {
      return await this.prisma.workshopService.create({
        data: {
          service: dto.service as WorkshopServiceType,
          price: dto.price,
          duration: dto.duration,
          workshopId: workshop.id,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This service already exists in your workshop.',
        );
      }

      throw error;
    }
  }

  async findMyServices(userId: number) {
    const workshop = await this.findMyWorkshop(userId);

    return this.prisma.workshopService.findMany({
      where: {
        workshopId: workshop.id,
      },
      orderBy: {
        service: 'asc',
      },
    });
  }

  async updateMyService(
    userId: number,
    serviceId: number,
    dto: UpdateWorkshopServiceDto,
  ) {
    const workshop = await this.findMyWorkshop(userId);

    const service = await this.prisma.workshopService.findFirst({
      where: {
        id: serviceId,
        workshopId: workshop.id,
      },
    });

    if (!service) {
      throw new NotFoundException('Service not found.');
    }

    return this.prisma.workshopService.update({
      where: {
        id: serviceId,
      },
      data: dto,
    });
  }

  async removeMyService(userId: number, serviceId: number) {
    const workshop = await this.findMyWorkshop(userId);

    const service = await this.prisma.workshopService.findFirst({
      where: {
        id: serviceId,
        workshopId: workshop.id,
      },
    });

    if (!service) {
      throw new NotFoundException('Service not found.');
    }

    try {
      return await this.prisma.workshopService.delete({
        where: {
          id: serviceId,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'This service is associated with existing bookings.',
        );
      }

      throw error;
    }
  }

  async findMyBookings(userId: number, filters: FilterBookingDto) {
    const workshop = await this.findMyWorkshop(userId);

    const { status, date, startDate, endDate, customerName } = filters;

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
        workshopId: workshop.id,

        ...(status ? { status } : {}),

        ...(Object.keys(appointmentAt).length > 0 ? { appointmentAt } : {}),

        ...(customerName
          ? {
              user: {
                name: {
                  contains: customerName,
                  mode: 'insensitive',
                },
              },
            }
          : {}),
      },

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
          },
        },
        car: true,
        services: {
          include: {
            workshopService: true,
          },
        },
      },

      orderBy: {
        appointmentAt: 'asc',
      },
    });
  }

  async findMyBooking(userId: number, bookingId: number) {
    const workshop = await this.findMyWorkshop(userId);

    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        workshopId: workshop.id,
      },
      include: this.bookingInclude,
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    return booking;
  }

  private async transitionBooking(
    userId: number,
    bookingId: number,
    fromStatus: BookingStatus,
    toStatus: BookingStatus,
  ) {
    const workshop = await this.findMyWorkshop(userId);

    const result = await this.prisma.booking.updateMany({
      where: {
        id: bookingId,
        workshopId: workshop.id,
        status: fromStatus,
      },
      data: {
        status: toStatus,
      },
    });

    if (result.count === 0) {
      const booking = await this.prisma.booking.findFirst({
        where: {
          id: bookingId,
          workshopId: workshop.id,
        },
      });

      if (!booking) {
        throw new NotFoundException('Booking not found.');
      }

      throw new BadRequestException(
        `Cannot change booking from ${booking.status} to ${toStatus}.`,
      );
    }

    return this.prisma.booking.findUnique({
      where: {
        id: bookingId,
      },
      include: this.bookingInclude,
    });
  }

  async confirmBooking(userId: number, bookingId: number) {
    return this.transitionBooking(
      userId,
      bookingId,
      BookingStatus.PENDING,
      BookingStatus.CONFIRMED,
    );
  }

  async rejectBooking(userId: number, bookingId: number) {
    return this.transitionBooking(
      userId,
      bookingId,
      BookingStatus.PENDING,
      BookingStatus.REJECTED,
    );
  }

  async startBooking(userId: number, bookingId: number) {
    return this.transitionBooking(
      userId,
      bookingId,
      BookingStatus.CONFIRMED,
      BookingStatus.IN_PROGRESS,
    );
  }

  async completeBooking(userId: number, bookingId: number) {
    return this.transitionBooking(
      userId,
      bookingId,
      BookingStatus.IN_PROGRESS,
      BookingStatus.COMPLETED,
    );
  }
}
