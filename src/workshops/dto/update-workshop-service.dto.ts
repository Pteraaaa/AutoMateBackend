import { IsIn, IsNumber, IsOptional, Min, IsInt } from 'class-validator';

import * as createWorkshopServiceDto from './create-workshop-service.dto.js';

export class UpdateWorkshopServiceDto {
  @IsOptional()
  @IsIn([...createWorkshopServiceDto.WORKSHOP_SERVICE_TYPES])
  service?: createWorkshopServiceDto.WorkshopServiceType;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  duration?: number;
}
