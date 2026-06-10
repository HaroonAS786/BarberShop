import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Role } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateReviewDto, UpdateReviewStatusDto } from "./dto/review.dto";

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReviewDto, user: { sub: string; role: Role }) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id: dto.appointmentId } });
    if (!appointment) throw new NotFoundException("Appointment not found.");
    if (appointment.customerId !== user.sub) throw new ForbiddenException("Only the customer can review this appointment.");
    if (appointment.status !== "COMPLETED") throw new BadRequestException("Only completed appointments can be reviewed.");
    return this.prisma.review.create({
      data: {
        appointmentId: appointment.id,
        customerId: user.sub,
        barberId: appointment.barberId,
        rating: dto.rating,
        comment: dto.comment
      }
    });
  }

  listByBarber(barberId: string) {
    return this.prisma.review.findMany({
      where: { barberId, status: "PUBLISHED" },
      include: { customer: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" }
    });
  }

  listAdmin() {
    return this.prisma.review.findMany({
      include: { barber: { include: { user: true } }, customer: true, appointment: true },
      orderBy: { createdAt: "desc" }
    });
  }

  updateStatus(id: string, dto: UpdateReviewStatusDto) {
    return this.prisma.review.update({ where: { id }, data: { status: dto.status } });
  }
}
