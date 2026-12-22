import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { WorkshopsModule } from './workshops/workshops.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma/prisma.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { CarsModule } from './cars/cars.module.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { ChatModule } from './chat/chat.module.js';
import { MitraModule } from './mitra/mitra.module.js';
import { ReviewModule } from './review/review.module.js';
import { TowingModule } from './towing/towing.module.js';

@Module({
  imports: [UsersModule, WorkshopsModule, AuthModule, ConfigModule.forRoot({
    isGlobal: true,
    envFilePath: '.env'
  }), PrismaModule, CarsModule, BookingsModule, ChatModule, MitraModule, ReviewModule, TowingModule],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
