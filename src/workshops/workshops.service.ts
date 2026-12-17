import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import { CreateWorkshopServiceDto } from './dto/create-workshop-service.dto.js';
import type { WorkshopServiceType } from './dto/create-workshop-service.dto.js';
import { UpdateWorkshopServiceDto } from './dto/update-workshop-service.dto.js';


@Injectable()
export class WorkshopsService {
  constructor(private readonly prisma: PrismaService) {}

  // Retrieve all workshops and their services
  async findAll() {
    return this.prisma.workshop.findMany({
      include: {
        services: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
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
      throw new NotFoundException(
        `Workshop with ID ${id} not found`,
      );
    }

    return workshop;
  }

  // Remaining CRUD operations will be implemented next

  async create(createWorkshopDto: CreateWorkshopDto) {
      return this.prisma.workshop.create({
          data: {
              name: createWorkshopDto.name,
              phoneNumber: createWorkshopDto.phoneNumber,
              address: createWorkshopDto.address,
              latitude: createWorkshopDto.latitude,
              longitude: createWorkshopDto.longitude,
              description: createWorkshopDto.description,
              rating: createWorkshopDto.rating,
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


  async createService(
    workshopId: number,
    createDto: CreateWorkshopServiceDto,
  ) {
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

    const workshopService =
      await this.prisma.workshopService.findFirst({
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

    const workshopService =
      await this.prisma.workshopService.findFirst({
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
}
