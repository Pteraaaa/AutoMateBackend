
import {
    IsNumber,
    IsOptional,
    IsString,
} from 'class-validator';

export class CreateWorkshopDto {
    @IsString()
    name!: string;

    @IsString()
    phoneNumber!: string;

    @IsString()
    address!: string;

    @IsNumber()
    latitude!: number;

    @IsNumber()
    longitude!: number;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsNumber()
    rating?: number;
}
