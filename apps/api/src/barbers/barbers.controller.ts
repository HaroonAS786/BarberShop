import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { BarbersService } from "./barbers.service";
import { CreateBarberDto, UpdateBarberDto } from "./dto/barber.dto";

@ApiTags("Barbers")
@Controller("barbers")
export class BarbersController {
  constructor(private readonly barbers: BarbersService) {}

  @Get()
  list(@Query() query: Record<string, string | undefined>) {
    return this.barbers.list(query);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.barbers.get(id);
  }

  @Get(":id/services")
  services(@Param("id") id: string) {
    return this.barbers.services(id);
  }

  @Get(":id/availability")
  availability(@Param("id") id: string) {
    return this.barbers.availability(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Post()
  create(@Body() dto: CreateBarberDto) {
    return this.barbers.create(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.BARBER)
  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateBarberDto) {
    return this.barbers.update(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.barbers.remove(id);
  }
}
