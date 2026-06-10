import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AvailabilityService } from "./availability.service";
import { GetSlotsDto, HolidayDto, TimeOffDto, UpsertBarberAvailabilityDto } from "./dto/availability.dto";

@ApiTags("Availability")
@Controller()
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get("availability/slots")
  slots(@Query() dto: GetSlotsDto) {
    return this.availability.getSlots(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.BARBER)
  @Post("availability/barber")
  createBarberAvailability(@Body() dto: UpsertBarberAvailabilityDto) {
    return this.availability.createBarberAvailability(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.BARBER)
  @Patch("availability/barber/:id")
  updateBarberAvailability(@Param("id") id: string, @Body() dto: Partial<UpsertBarberAvailabilityDto>) {
    return this.availability.updateBarberAvailability(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.BARBER)
  @Post("time-off")
  createTimeOff(@Body() dto: TimeOffDto) {
    return this.availability.createTimeOff(dto);
  }

  @Get("holidays")
  holidays(@Query("branchId") branchId?: string) {
    return this.availability.listHolidays(branchId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Post("holidays")
  createHoliday(@Body() dto: HolidayDto) {
    return this.availability.createHoliday(dto);
  }
}
