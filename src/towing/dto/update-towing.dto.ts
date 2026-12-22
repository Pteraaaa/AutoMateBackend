import { IsEnum, IsOptional, IsNumber, Min } from 'class-validator';
import { TowingRequestStatus } from '@prisma/client';

export class UpdateTowingStatusDto {
  @IsEnum(TowingRequestStatus)
  status: TowingRequestStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  finalPrice?: number;
}