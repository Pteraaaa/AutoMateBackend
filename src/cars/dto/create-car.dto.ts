import {
  IsString,
  IsInt,
  IsIn,
  IsOptional,
  Min,
  Max,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateCarDto {
  @IsString()
  @MinLength(2)
  brand: string;

  @IsString()
  @MinLength(1)
  model: string;

  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear() + 1)
  year: number;

  @IsString()
  @MinLength(1)
  @MaxLength(20)
  licensePlate: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  color?: string;

  @IsIn(['MANUAL', 'AUTOMATIC'])
  transmission: 'MANUAL' | 'AUTOMATIC';

  @IsIn(['GAS', 'DIESEL', 'ELECTRIC', 'HYBRID'])
  fuelType: 'GAS' | 'DIESEL' | 'ELECTRIC' | 'HYBRID';
}