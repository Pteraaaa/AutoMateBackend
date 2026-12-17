import {
    IsIn,
    IsNumber,
    IsOptional,
    Min,
    IsInt,
} from 'class-validator';

export const WORKSHOP_SERVICE_TYPES = [
    'ROUTINE',
    'OIL_FILTER',
    'BRAKES',
    'ELECTRICAL',
    'BODY_PAINT',
    'TUNE_UP',
    'EMERGENCY',
    'MECHANIC',
] as const;

export type WorkshopServiceType =
    (typeof WORKSHOP_SERVICE_TYPES)[number];

export class CreateWorkshopServiceDto {
    @IsIn([...WORKSHOP_SERVICE_TYPES])
    service!: WorkshopServiceType;

    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price!: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    duration?: number;
}
