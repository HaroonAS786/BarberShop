import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PaymentMethod } from "@prisma/client";
import { IsArray, IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength } from "class-validator";

export class CreateAppointmentDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  serviceIds!: string[];

  @ApiProperty()
  @IsString()
  branchId!: string;

  @ApiPropertyOptional({ description: "Omit for any available barber" })
  @IsOptional()
  @IsString()
  barberId?: string;

  @ApiProperty({ example: "2026-06-10" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @ApiProperty({ example: "10:30" })
  @IsString()
  startTime!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiProperty()
  @IsString()
  phone!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerNotes?: string;

  @ApiProperty({ enum: PaymentMethod })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponCode?: string;
}

export class RescheduleAppointmentDto {
  @ApiProperty({ example: "2026-06-10" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @ApiProperty({ example: "14:00" })
  @IsString()
  startTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  barberId?: string;
}

export class CancelAppointmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
