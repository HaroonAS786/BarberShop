import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { OptionalJwtAuthGuard } from "../common/guards/optional-jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AppointmentsService } from "./appointments.service";
import { CancelAppointmentDto, CreateAppointmentDto, RescheduleAppointmentDto } from "./dto/appointment.dto";

@ApiTags("Appointments")
@Controller("appointments")
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Post()
  create(@Body() dto: CreateAppointmentDto, @CurrentUser() user?: { sub: string; role: Role }) {
    return this.appointments.create(dto, user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get("my")
  my(@CurrentUser() user: { sub: string; role: Role }) {
    return this.appointments.my(user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  get(@Param("id") id: string, @CurrentUser() user: { sub: string; role: Role }) {
    return this.appointments.get(id, user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch(":id/reschedule")
  reschedule(@Param("id") id: string, @Body() dto: RescheduleAppointmentDto, @CurrentUser() user: { sub: string; role: Role }) {
    return this.appointments.reschedule(id, dto, user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch(":id/cancel")
  cancel(@Param("id") id: string, @Body() dto: CancelAppointmentDto, @CurrentUser() user: { sub: string; role: Role }) {
    return this.appointments.cancel(id, user, dto.reason);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.BARBER)
  @Patch(":id/complete")
  complete(@Param("id") id: string, @CurrentUser() user: { sub: string; role: Role }) {
    return this.appointments.complete(id, user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.BARBER)
  @Patch(":id/no-show")
  noShow(@Param("id") id: string, @CurrentUser() user: { sub: string; role: Role }) {
    return this.appointments.noShow(id, user);
  }
}
