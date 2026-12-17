
import {
    IsInt,
    IsNumber,
    IsOptional,
    Min,
} from 'class-validator';

export class UpdateWorkshopServiceDto {
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    duration?: number;
}
