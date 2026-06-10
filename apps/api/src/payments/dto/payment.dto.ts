import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";

export enum CheckoutType {
  DEPOSIT = "DEPOSIT",
  FULL = "FULL"
}

export class CreateCheckoutSessionDto {
  @ApiProperty()
  @IsString()
  appointmentId!: string;

  @ApiPropertyOptional({ enum: CheckoutType })
  @IsOptional()
  @IsEnum(CheckoutType)
  type?: CheckoutType;
}

export class RefundDto {
  @ApiProperty()
  @IsString()
  appointmentId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount?: number;
}
