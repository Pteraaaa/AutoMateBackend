import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text!: string;
}

export class AnswerEstimateDto {
  @IsBoolean()
  approved!: boolean;
}

export class CreateConversationDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  workshopId?: number;

  @IsOptional()
  @IsString()
  workshopName?: string;

  @IsOptional()
  @IsIn(['WORKSHOP', 'TOWING'])
  kind?: 'WORKSHOP' | 'TOWING';
}

export class OpenCustomerChatDto {
  @IsInt()
  @Min(1)
  customerId!: number;
}

export class CreateEstimateDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsInt()
  @Min(0)
  price!: number;
}
