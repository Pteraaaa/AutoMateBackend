import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import {
  Prisma,
  TowingRequestStatus,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTowingRequestDto } from './dto/create-towing.dto.js';
import { UpdateTowingStatusDto } from './dto/update-towing.dto.js';

@Injectable()
export class TowingService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // PUBLIC: GET ALL AVAILABLE TOWING PROVIDERS
  // ==========================================

  async findProviders() {
    return this.prisma.workshop.findMany({
      where: {
        isTowingProvider: true,
        isAvailable: true,
      },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        latitude: true,
        longitude: true,
        rating: true,
        phoneNumber: true,
        isAvailable: true,
        isOpen24Hours: true,
        startingPrice: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  // ==========================================
  // PUBLIC: GET ONE TOWING PROVIDER
  // ==========================================

  async findProvider(providerId: number) {
    const provider = await this.prisma.workshop.findFirst({
      where: {
        id: providerId,
        isTowingProvider: true,
      },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        latitude: true,
        longitude: true,
        rating: true,
        phoneNumber: true,
        isAvailable: true,
        isOpen24Hours: true,
        startingPrice: true,
      },
    });

    if (!provider) {
      throw new NotFoundException('Towing provider not found.');
    }

    return provider;
  }

  // ==========================================
  // CUSTOMER: CREATE TOWING REQUEST
  // ==========================================

  async createRequest(
    customerId: number,
    dto: CreateTowingRequestDto,
  ) {
    const provider = await this.prisma.workshop.findUnique({
      where: {
        id: dto.towingProviderId,
      },
    });

    if (!provider || !provider.isTowingProvider) {
      throw new NotFoundException('Towing provider not found.');
    }

    if (!provider.isAvailable) {
      throw new BadRequestException(
        'This towing provider is currently unavailable.',
      );
    }

    const customer = await this.prisma.user.findUnique({
      where: {
        id: customerId,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!customer || customer.role !== 'CUSTOMER') {
      throw new ForbiddenException(
        'Only customers can create towing requests.',
      );
    }

    return this.prisma.towingRequest.create({
      data: {
        pickupAddress: dto.pickupAddress,
        pickupLatitude: dto.pickupLatitude,
        pickupLongitude: dto.pickupLongitude,

        destinationAddress: dto.destinationAddress,
        destinationLatitude: dto.destinationLatitude,
        destinationLongitude: dto.destinationLongitude,

        vehicleDescription: dto.vehicleDescription,
        notes: dto.notes,

        estimatedPrice: provider.startingPrice,

        customerId,
        towingProviderId: provider.id,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
        towingProvider: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
      },
    });
  }

  // ==========================================
  // CUSTOMER: GET MY REQUESTS
  // ==========================================

  async findMyRequests(customerId: number) {
    return this.prisma.towingRequest.findMany({
      where: {
        customerId,
      },
      include: {
        towingProvider: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
            address: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // ==========================================
  // CUSTOMER: GET REQUEST DETAILS
  // ==========================================

  async findMyRequest(customerId: number, requestId: number) {
    const request = await this.prisma.towingRequest.findFirst({
      where: {
        id: requestId,
        customerId,
      },
      include: {
        towingProvider: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Towing request not found.');
    }

    return request;
  }

  // ==========================================
  // CUSTOMER: CANCEL REQUEST
  // ==========================================

  async cancelRequest(customerId: number, requestId: number) {
    const request = await this.prisma.towingRequest.findFirst({
      where: {
        id: requestId,
        customerId,
      },
    });

    if (!request) {
      throw new NotFoundException('Towing request not found.');
    }

    if (
      request.status !== TowingRequestStatus.REQUESTED &&
      request.status !== TowingRequestStatus.ACCEPTED
    ) {
      throw new BadRequestException(
        'This towing request cannot be cancelled.',
      );
    }

    return this.prisma.towingRequest.update({
      where: {
        id: requestId,
      },
      data: {
        status: TowingRequestStatus.CANCELLED,
      },
      include: {
        towingProvider: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
      },
    });
  }

  // ==========================================
  // MITRA: VERIFY TOWING PROVIDER OWNERSHIP
  // ==========================================

  private async findOwnedTowingProvider(userId: number) {
    const provider = await this.prisma.workshop.findUnique({
      where: {
        ownerId: userId,
      },
    });

    if (!provider) {
      throw new NotFoundException(
        'Workshop profile not found.',
      );
    }

    if (!provider.isTowingProvider) {
      throw new ForbiddenException(
        'This account is not registered as a towing provider.',
      );
    }

    return provider;
  }

  // ==========================================
  // MITRA: GET INCOMING REQUESTS
  // ==========================================

  async findProviderRequests(userId: number) {
    const provider = await this.findOwnedTowingProvider(userId);

    return this.prisma.towingRequest.findMany({
      where: {
        towingProviderId: provider.id,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // ==========================================
  // MITRA: UPDATE REQUEST STATUS
  // ==========================================

  async updateRequestStatus(
    userId: number,
    requestId: number,
    dto: UpdateTowingStatusDto,
  ) {
    const provider = await this.findOwnedTowingProvider(userId);

    const request = await this.prisma.towingRequest.findFirst({
      where: {
        id: requestId,
        towingProviderId: provider.id,
      },
    });

    if (!request) {
      throw new NotFoundException('Towing request not found.');
    }

    const allowedTransitions: Record<
      TowingRequestStatus,
      TowingRequestStatus[]
    > = {
      REQUESTED: [
        TowingRequestStatus.ACCEPTED,
        TowingRequestStatus.REJECTED,
      ],
      ACCEPTED: [
        TowingRequestStatus.DRIVER_EN_ROUTE,
      ],
      REJECTED: [],
      DRIVER_EN_ROUTE: [
        TowingRequestStatus.ARRIVED,
      ],
      ARRIVED: [
        TowingRequestStatus.IN_PROGRESS,
      ],
      IN_PROGRESS: [
        TowingRequestStatus.COMPLETED,
      ],
      COMPLETED: [],
      CANCELLED: [],
    };

    if (!allowedTransitions[request.status].includes(dto.status)) {
      throw new BadRequestException(
        `Cannot change status from ${request.status} to ${dto.status}.`,
      );
    }

    if (
      dto.finalPrice !== undefined &&
      dto.status !== TowingRequestStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'Final price can only be provided when completing a request.',
      );
    }

    return this.prisma.towingRequest.update({
      where: {
        id: requestId,
      },
      data: {
        status: dto.status,
        ...(dto.finalPrice !== undefined
          ? {
              finalPrice: new Prisma.Decimal(dto.finalPrice),
            }
          : {}),
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
      },
    });
  }
}