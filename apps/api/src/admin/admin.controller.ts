import { Body, Controller, Get, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { IsBoolean, IsInt, IsOptional, Min } from "class-validator";
import { AuthService } from "../auth/auth.service";
import { AdminCreateUserDto } from "../auth/dto/auth.dto";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AppointmentsService } from "../appointments/appointments.service";
import { PrismaService } from "../prisma/prisma.service";

class UpdateBookingSettingDto {
  @IsOptional()
  @IsBoolean()
  guestBookingEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  minimumNoticeMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxAdvanceBookingDays?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  cancellationWindowMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  rescheduleWindowMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  depositPercentage?: number;
}

@ApiTags("Admin")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("admin")
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly appointments: AppointmentsService
  ) {}

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get("appointments")
  appointmentsList() {
    return this.appointments.adminList();
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get("customers")
  customers() {
    return this.prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: { id: true, fullName: true, email: true, phone: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" }
    });
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get("settings")
  async settings() {
    return (await this.prisma.bookingSetting.findFirst()) ?? this.prisma.bookingSetting.create({ data: {} });
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch("settings")
  async updateSettings(@Body() dto: UpdateBookingSettingDto) {
    const existing = await this.prisma.bookingSetting.findFirst();
    return existing
      ? this.prisma.bookingSetting.update({ where: { id: existing.id }, data: dto })
      : this.prisma.bookingSetting.create({ data: dto });
  }

  @Roles(Role.SUPER_ADMIN)
  @Get("admins")
  admins() {
    return this.prisma.user.findMany({
      where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
      select: { id: true, fullName: true, email: true, phone: true, role: true, status: true, createdAt: true }
    });
  }

  @Roles(Role.SUPER_ADMIN)
  @Post("admins")
  createAdmin(@Body() dto: AdminCreateUserDto) {
    return this.auth.register(dto, dto.role ?? "ADMIN");
  }
}
