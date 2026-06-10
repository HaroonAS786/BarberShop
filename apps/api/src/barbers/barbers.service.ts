import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBarberDto, UpdateBarberDto } from "./dto/barber.dto";

@Injectable()
export class BarbersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: Record<string, string | undefined>) {
    const where: Prisma.BarberProfileWhereInput = {
      isAvailable: query.availableToday === "true" ? true : undefined,
      branchId: query.branchId || undefined,
      rating: query.minRating ? { gte: Number(query.minRating) } : undefined,
      services: query.serviceId ? { some: { serviceId: query.serviceId } } : undefined,
      user: query.search ? { fullName: { contains: query.search, mode: "insensitive" } } : undefined
    };
    const barbers = await this.prisma.barberProfile.findMany({
      where,
      include: { user: true, branch: true, services: { include: { service: true } } },
      orderBy: this.orderBy(query.sort)
    });
    return barbers.map((barber) => ({
      ...barber,
      fullName: barber.user.fullName,
      email: barber.user.email,
      phone: barber.user.phone,
      user: undefined
    }));
  }

  async get(id: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { id },
      include: {
        user: true,
        branch: true,
        services: { include: { service: { include: { category: true } } } },
        availability: true,
        reviews: { where: { status: "PUBLISHED" }, take: 8, orderBy: { createdAt: "desc" } }
      }
    });
    if (!barber) throw new NotFoundException("Barber not found.");
    return { ...barber, fullName: barber.user.fullName, email: barber.user.email, phone: barber.user.phone, user: undefined };
  }

  async services(id: string) {
    const records = await this.prisma.barberService.findMany({
      where: { barberId: id },
      include: { service: { include: { category: true } } },
      orderBy: { service: { name: "asc" } }
    });
    return records.map((record) => record.service);
  }

  availability(id: string) {
    return this.prisma.barberAvailability.findMany({ where: { barberId: id }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] });
  }

  async create(dto: CreateBarberDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) throw new BadRequestException("A user with this email already exists.");
    return this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email.toLowerCase(),
        phone: dto.phone,
        role: "BARBER",
        emailVerified: true,
        passwordHash: await bcrypt.hash(dto.password, 12),
        barberProfile: {
          create: {
            bio: dto.bio,
            profileImage: dto.profileImage,
            specialties: dto.specialties ?? [],
            experienceYears: dto.experienceYears ?? 0,
            branchId: dto.branchId,
            services: { create: (dto.serviceIds ?? []).map((serviceId) => ({ serviceId })) },
            availability: {
              create: [1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, startTime: "09:00", endTime: "18:00" }))
            }
          }
        }
      },
      include: { barberProfile: { include: { services: true, availability: true } } }
    });
  }

  async update(id: string, dto: UpdateBarberDto) {
    const { serviceIds, ...profile } = dto;
    return this.prisma.$transaction(async (tx) => {
      if (serviceIds) {
        await tx.barberService.deleteMany({ where: { barberId: id } });
        await tx.barberService.createMany({ data: serviceIds.map((serviceId) => ({ barberId: id, serviceId })), skipDuplicates: true });
      }
      return tx.barberProfile.update({
        where: { id },
        data: profile,
        include: { user: true, branch: true, services: { include: { service: true } } }
      });
    });
  }

  async remove(id: string) {
    const upcoming = await this.prisma.appointment.count({
      where: {
        barberId: id,
        startTime: { gte: new Date() },
        status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] }
      }
    });
    if (upcoming > 0) throw new BadRequestException("Resolve upcoming appointments before disabling this barber.");
    return this.prisma.barberProfile.update({ where: { id }, data: { isAvailable: false } });
  }

  private orderBy(sort?: string): Prisma.BarberProfileOrderByWithRelationInput[] {
    switch (sort) {
      case "rating":
        return [{ rating: "desc" }, { user: { fullName: "asc" } }];
      case "experience":
        return [{ experienceYears: "desc" }, { user: { fullName: "asc" } }];
      case "name":
        return [{ user: { fullName: "asc" } }];
      case "availability":
        return [{ isAvailable: "desc" }, { rating: "desc" }, { user: { fullName: "asc" } }];
      default:
        return [{ rating: "desc" }, { experienceYears: "desc" }, { user: { fullName: "asc" } }];
    }
  }
}
