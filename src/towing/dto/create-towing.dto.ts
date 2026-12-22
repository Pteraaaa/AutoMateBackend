import {
  IsString,
  IsOptional,
  IsNumber,
  MinLength,
} from 'class-validator';

export class CreateTowingRequestDto {
  @IsNumber()
  towingProviderId: number;

  @IsString()
  @MinLength(5)
  pickupAddress: string;

  @IsOptional()
  @IsNumber()
  pickupLatitude?: number;

  @IsOptional()
  @IsNumber()
  pickupLongitude?: number;

  @IsOptional()
  @IsString()
  destinationAddress?: string;

  @IsOptional()
  @IsNumber()
  destinationLatitude?: number;

  @IsOptional()
  @IsNumber()
  destinationLongitude?: number;

  @IsString()
  @MinLength(2)
  vehicleDescription: string;

  @IsOptional()
  @IsString()
  notes?: string;
}