import {
  IsInt,
  IsArray,
  ArrayNotEmpty,
  ArrayUnique,
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  carId: number;

  @IsInt()
  @Min(1)
  workshopId: number;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsInt({ each: true })
  serviceIds: number[];

  @IsDateString()
  appointmentAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
