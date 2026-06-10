import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateServiceDto, UpdateServiceDto } from "./dto/service.dto";

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  list(query: Record<string, string | undefined>) {
    const where: Prisma.ServiceWhereInput = {
      status: query.includeInactive === "true" ? undefined : "ACTIVE",
      name: query.search ? { contains: query.search, mode: "insensitive" } : undefined,
      categoryId: query.categoryId || undefined,
      price: {
        gte: query.minPrice ? Number(query.minPrice) : undefined,
        lte: query.maxPrice ? Number(query.maxPrice) : undefined
      },
      durationMinutes: { lte: query.maxDuration ? Number(query.maxDuration) : undefined },
      barbers: query.barberId ? { some: { barberId: query.barberId } } : undefined
    };

    const orderBy = this.orderBy(query.sort);
    return this.prisma.service.findMany({
      where,
      include: { category: true, barbers: { include: { barber: { include: { user: safeNestedUserSelect, branch: true } } } } },
      orderBy
    });
  }

  async get(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: { category: true, barbers: { include: { barber: { include: { user: safeNestedUserSelect, branch: true } } } } }
    });
    if (!service) throw new NotFoundException("Service not found.");
    return service;
  }

  create(dto: CreateServiceDto) {
    return this.prisma.service.create({
      data: { ...dto, price: new Prisma.Decimal(dto.price), bufferMinutes: dto.bufferMinutes ?? 0 },
      include: { category: true }
    });
  }

  update(id: string, dto: UpdateServiceDto) {
    return this.prisma.service.update({
      where: { id },
      data: { ...dto, price: dto.price === undefined ? undefined : new Prisma.Decimal(dto.price) },
      include: { category: true }
    });
  }

  async archive(id: string) {
    const futureUse = await this.prisma.appointmentService.count({
      where: {
        serviceId: id,
        appointment: {
          startTime: { gte: new Date() },
          status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] }
        }
      }
    });
    if (futureUse > 0) {
      throw new BadRequestException("This service is used in future bookings. Archive it after resolving appointments.");
    }
    return this.prisma.service.update({ where: { id }, data: { status: "ARCHIVED" } });
  }

  private orderBy(sort?: string): Prisma.ServiceOrderByWithRelationInput[] {
    switch (sort) {
      case "price_asc":
        return [{ price: "asc" }, { name: "asc" }];
      case "price_desc":
        return [{ price: "desc" }, { name: "asc" }];
      case "duration":
        return [{ durationMinutes: "asc" }, { name: "asc" }];
      case "category":
        return [{ category: { sortOrder: "asc" } }, { name: "asc" }];
      case "featured":
      case "popularity":
        return [{ isFeatured: "desc" }, { name: "asc" }];
      default:
        return [{ isFeatured: "desc" }, { category: { sortOrder: "asc" } }, { name: "asc" }];
    }
  }
}

const safeNestedUserSelect = {
  select: {
    id: true,
    fullName: true,
    email: true,
    phone: true,
    role: true,
    status: true,
    emailVerified: true,
    createdAt: true,
    updatedAt: true
  }
} satisfies Prisma.UserDefaultArgs;
