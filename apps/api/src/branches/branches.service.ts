import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBranchDto, UpdateBranchDto } from "./dto/branch.dto";

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeInactive = false) {
    return this.prisma.branch.findMany({
      where: includeInactive ? {} : { status: "ACTIVE" },
      include: { businessHours: true, holidays: true, _count: { select: { barbers: true } } },
      orderBy: [{ city: "asc" }, { name: "asc" }]
    });
  }

  async get(id: string) {
    const branch = await this.prisma.branch.findUnique({
      where: { id },
      include: { businessHours: true, holidays: true, barbers: { include: { user: true } } }
    });
    if (!branch) throw new NotFoundException("Branch not found.");
    return branch;
  }

  create(dto: CreateBranchDto) {
    return this.prisma.branch.create({
      data: {
        ...dto,
        latitude: dto.latitude === undefined ? undefined : new Prisma.Decimal(dto.latitude),
        longitude: dto.longitude === undefined ? undefined : new Prisma.Decimal(dto.longitude),
        businessHours: {
          create: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            dayOfWeek,
            openTime: dayOfWeek === 6 ? "10:00" : "09:00",
            closeTime: dayOfWeek === 6 ? "17:00" : "19:00",
            isClosed: false
          })).concat([{ dayOfWeek: 0, openTime: "00:00", closeTime: "00:00", isClosed: true }])
        }
      },
      include: { businessHours: true }
    });
  }

  update(id: string, dto: UpdateBranchDto) {
    return this.prisma.branch.update({
      where: { id },
      data: {
        ...dto,
        latitude: dto.latitude === undefined ? undefined : new Prisma.Decimal(dto.latitude),
        longitude: dto.longitude === undefined ? undefined : new Prisma.Decimal(dto.longitude)
      }
    });
  }

  async archive(id: string) {
    const upcoming = await this.prisma.appointment.count({
      where: {
        branchId: id,
        startTime: { gte: new Date() },
        status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] }
      }
    });
    if (upcoming > 0) throw new BadRequestException("Resolve upcoming appointments before disabling this branch.");
    return this.prisma.branch.update({ where: { id }, data: { status: "ARCHIVED" } });
  }
}
