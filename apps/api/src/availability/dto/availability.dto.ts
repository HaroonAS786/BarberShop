import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsDateString, IsInt, IsOptional, IsString, Matches, Min } from "class-validator";

export class GetSlotsDto {
  @ApiProperty()
  @IsString()
  branchId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  barberId?: string;

  @ApiProperty({ description: "Comma-separated service IDs" })
  @IsString()
  serviceIds!: string;

  @ApiProperty({ example: "2026-06-10" })
  @IsDateString()
  date!: string;
}

export class UpsertBarberAvailabilityDto {
  @ApiProperty()
  @IsString()
  barberId!: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  dayOfWeek!: number;

  @ApiProperty()
  @Matches(/^\d{2}:\d{2}$/)
  startTime!: string;

  @ApiProperty()
  @Matches(/^\d{2}:\d{2}$/)
  endTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class TimeOffDto {
  @ApiProperty()
  @IsString()
  barberId!: string;

  @ApiProperty()
  @IsDateString()
  startDateTime!: string;

  @ApiProperty()
  @IsDateString()
  endDateTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

export class HolidayDto {
  @ApiProperty()
  @IsString()
  branchId!: string;

  @ApiProperty()
  @IsDateString()
  date!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isClosed?: boolean;
}
