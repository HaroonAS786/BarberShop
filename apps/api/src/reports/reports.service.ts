import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard() {
    const [appointments, revenue, customers, barbers, pendingReviews] = await Promise.all([
      this.prisma.appointment.count(),
      this.prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
      this.prisma.user.count({ where: { role: "CUSTOMER" } }),
      this.prisma.barberProfile.count({ where: { isAvailable: true } }),
      this.prisma.review.count({ where: { status: "PENDING" } })
    ]);
    return {
      appointments,
      revenue: revenue._sum.amount ?? 0,
      customers,
      activeBarbers: barbers,
      pendingReviews
    };
  }

  revenue() {
    return this.prisma.payment.groupBy({
      by: ["status"],
      _sum: { amount: true },
      _count: true
    });
  }

  bookings() {
    return this.prisma.appointment.groupBy({
      by: ["status"],
      _count: true
    });
  }

  barbers() {
    return this.prisma.barberProfile.findMany({
      include: {
        user: true,
        _count: { select: { appointments: true, reviews: true } }
      },
      orderBy: { rating: "desc" }
    });
  }
}
