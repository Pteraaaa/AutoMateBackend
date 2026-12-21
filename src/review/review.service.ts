import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  // Submit a review for a completed booking
  async create(userId: number, dto: CreateReviewDto) {
    // 1. Check whether the booking belongs to this customer
    const booking = await this.prisma.booking.findFirst({
      where: {
        id: dto.bookingId,
        userId,
      },
      select: {
        id: true,
        workshopId: true,
        status: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    // 2. Only completed bookings can be reviewed
    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestException(
        'You can only review completed bookings.',
      );
    }

    // 3. Create the review and update the workshop rating
    try {
      return await this.prisma.$transaction(async (tx) => {
        const review = await tx.review.create({
          data: {
            rating: dto.rating,
            comment: dto.comment,
            userId,
            workshopId: booking.workshopId,
            bookingId: booking.id,
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        // Recalculate the workshop's average rating
        const ratingResult = await tx.review.aggregate({
          where: {
            workshopId: booking.workshopId,
          },
          _avg: {
            rating: true,
          },
        });

        await tx.workshop.update({
          where: {
            id: booking.workshopId,
          },
          data: {
            rating: ratingResult._avg.rating,
          },
        });

        return review;
      });
    } catch (error: unknown) {
      // bookingId is unique, so this prevents duplicate reviews
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You have already reviewed this booking.',
        );
      }

      throw error;
    }
  }

  // Get all reviews for a workshop
  async findByWorkshop(workshopId: number) {
    const workshop = await this.prisma.workshop.findUnique({
      where: {
        id: workshopId,
      },
      select: {
        id: true,
      },
    });

    if (!workshop) {
      throw new NotFoundException('Workshop not found.');
    }

    const [reviews, summary] = await Promise.all([
      this.prisma.review.findMany({
        where: {
          workshopId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.review.aggregate({
        where: {
          workshopId,
        },
        _avg: {
          rating: true,
        },
        _count: {
          id: true,
        },
      }),
    ]);

    return {
      averageRating: summary._avg.rating ?? 0,
      totalReviews: summary._count.id,
      reviews,
    };
  }

  // Get the review for a specific booking
  async findByBooking(userId: number, bookingId: number) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    return this.prisma.review.findUnique({
      where: {
        bookingId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // Get reviews submitted by the logged-in customer
  async findMine(userId: number) {
    return this.prisma.review.findMany({
      where: {
        userId,
      },
      include: {
        workshop: {
          select: {
            id: true,
            name: true,
          },
        },
        booking: {
          select: {
            id: true,
            appointmentAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
