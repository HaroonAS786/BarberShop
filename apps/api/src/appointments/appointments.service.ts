import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Appointment, AppointmentStatus, Prisma, Role } from "@prisma/client";
import { AvailabilityService } from "../availability/availability.service";
import { dateWithTime, toDateOnly, addMinutes } from "../common/time";
import { CouponsService } from "../coupons/coupons.service";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateAppointmentDto, RescheduleAppointmentDto } from "./dto/appointment.dto";

const blockingStatuses: AppointmentStatus[] = ["PENDING", "CONFIRMED", "RESCHEDULED"];

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly coupons: CouponsService,
    private readonly notifications: NotificationsService
  ) {}

  async create(dto: CreateAppointmentDto, user?: { sub: string; role: Role }) {
    const settings = await this.prisma.bookingSetting.findFirst();
    if (!user && settings?.guestBookingEnabled === false) throw new ForbiddenException("Guest booking is disabled.");

    const services = await this.prisma.service.findMany({ where: { id: { in: dto.serviceIds }, status: "ACTIVE" } });
    if (services.length !== dto.serviceIds.length) throw new BadRequestException("One or more selected services are unavailable.");

    const subtotal = services.reduce((sum, service) => sum + Number(service.price), 0);
    const totalDurationMinutes = services.reduce((sum, service) => sum + service.durationMinutes + service.bufferMinutes, 0);
    const selectedStart = this.parseStart(dto.date, dto.startTime);
    const selectedEnd = addMinutes(selectedStart, totalDurationMinutes);

    const slots = await this.availability.getSlots({
      branchId: dto.branchId,
      barberId: dto.barberId,
      serviceIds: dto.serviceIds.join(","),
      date: dto.date
    });
    const matchingSlot = slots.find((slot) => {
      const sameStart = slot.startTime === selectedStart.toISOString() || slot.label === dto.startTime;
      return sameStart && (!dto.barberId || slot.barberId === dto.barberId);
    });
    if (!matchingSlot) throw new ConflictException("Selected time slot is no longer available.");

    const selectedBarberId = matchingSlot.barberId;
    const quote = dto.couponCode ? await this.coupons.validate(dto.couponCode, subtotal) : { discountAmount: 0, total: subtotal };
    const bookingReference = this.bookingReference();

    const appointment = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))", `${selectedBarberId}:${selectedStart.toISOString()}`);

      const overlap = await tx.appointment.count({
        where: {
          barberId: selectedBarberId,
          startTime: { lt: selectedEnd },
          endTime: { gt: selectedStart },
          status: { in: blockingStatuses }
        }
      });
      if (overlap > 0) throw new ConflictException("Selected time slot was just booked. Please choose another time.");

      if (dto.couponCode) await this.coupons.consume(dto.couponCode, tx);

      return tx.appointment.create({
        data: {
          customerId: user?.sub,
          guestName: user ? undefined : dto.fullName,
          guestEmail: user ? undefined : dto.email,
          guestPhone: user ? undefined : dto.phone,
          barberId: selectedBarberId,
          branchId: dto.branchId,
          status: dto.paymentMethod === "STRIPE" ? "PENDING" : "CONFIRMED",
          appointmentDate: toDateOnly(dto.date),
          startTime: selectedStart,
          endTime: selectedEnd,
          totalDurationMinutes,
          subtotal: new Prisma.Decimal(subtotal),
          discountAmount: new Prisma.Decimal(quote.discountAmount),
          totalAmount: new Prisma.Decimal(quote.total),
          paymentStatus: dto.paymentMethod === "STRIPE" ? "PENDING" : "UNPAID",
          paymentMethod: dto.paymentMethod,
          customerNotes: dto.customerNotes,
          bookingReference,
          services: {
            create: services.map((service) => ({
              serviceId: service.id,
              price: service.price,
              durationMinutes: service.durationMinutes
            }))
          }
        },
        include: this.appointmentInclude()
      });
    });

    await this.notifications.notifyUser({
      userId: appointment.customerId,
      email: user ? appointment.customer?.email : appointment.guestEmail,
      phone: user ? appointment.customer?.phone : appointment.guestPhone,
      title: "Booking received",
      message: `Your BarberBook appointment ${appointment.bookingReference} is scheduled for ${appointment.startTime.toISOString()}.`,
      type: "BOOKING_CONFIRMATION"
    });

    return appointment;
  }

  async my(user: { sub: string; role: Role }) {
    const where =
      user.role === "BARBER"
        ? { barber: { userId: user.sub } }
        : user.role === "ADMIN" || user.role === "SUPER_ADMIN"
          ? {}
          : { customerId: user.sub };
    return this.prisma.appointment.findMany({
      where,
      include: this.appointmentInclude(),
      orderBy: { startTime: "desc" }
    });
  }

  async get(id: string, user: { sub: string; role: Role }) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id }, include: this.appointmentInclude() });
    if (!appointment) throw new NotFoundException("Appointment not found.");
    this.authorize(appointment, user);
    return appointment;
  }

  async adminList() {
    return this.prisma.appointment.findMany({
      include: this.appointmentInclude(),
      orderBy: { startTime: "desc" }
    });
  }

  async reschedule(id: string, dto: RescheduleAppointmentDto, user: { sub: string; role: Role }) {
    const appointment = await this.get(id, user);
    await this.assertRescheduleWindow(appointment);
    if (!blockingStatuses.includes(appointment.status)) throw new BadRequestException("Only active appointments can be rescheduled.");
    const serviceIds = appointment.services.map((item) => item.serviceId);
    const start = this.parseStart(dto.date, dto.startTime);
    const end = addMinutes(start, appointment.totalDurationMinutes);
    const barberId = dto.barberId ?? appointment.barberId;
    const slots = await this.availability.getSlots({
      branchId: appointment.branchId,
      barberId,
      serviceIds: serviceIds.join(","),
      date: dto.date
    });
    if (!slots.some((slot) => slot.barberId === barberId && (slot.startTime === start.toISOString() || slot.label === dto.startTime))) {
      throw new ConflictException("Requested reschedule slot is unavailable.");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))", `${barberId}:${start.toISOString()}`);
      const overlap = await tx.appointment.count({
        where: {
          id: { not: id },
          barberId,
          startTime: { lt: end },
          endTime: { gt: start },
          status: { in: blockingStatuses }
        }
      });
      if (overlap > 0) throw new ConflictException("Requested reschedule slot is no longer available.");
      return tx.appointment.update({
        where: { id },
        data: { barberId, appointmentDate: toDateOnly(dto.date), startTime: start, endTime: end, status: "RESCHEDULED" },
        include: this.appointmentInclude()
      });
    });
    await this.notifications.notifyUser({
      userId: updated.customerId,
      email: updated.customer?.email ?? updated.guestEmail,
      phone: updated.customer?.phone ?? updated.guestPhone,
      title: "Booking rescheduled",
      message: `Appointment ${updated.bookingReference} was moved to ${updated.startTime.toISOString()}.`,
      type: "BOOKING_RESCHEDULE"
    });
    return updated;
  }

  async cancel(id: string, user: { sub: string; role: Role }, reason?: string) {
    const appointment = await this.get(id, user);
    const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
    if (!isAdmin) await this.assertCancellationWindow(appointment);
    if (["COMPLETED", "NO_SHOW"].includes(appointment.status)) throw new BadRequestException("This appointment can no longer be cancelled.");
    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        status: isAdmin ? "CANCELLED_BY_ADMIN" : "CANCELLED_BY_CUSTOMER",
        internalNotes: reason,
        paymentStatus: appointment.paymentStatus === "PAID" ? "PARTIALLY_REFUNDED" : appointment.paymentStatus
      },
      include: this.appointmentInclude()
    });
    await this.notifications.notifyUser({
      userId: updated.customerId,
      email: updated.customer?.email ?? updated.guestEmail,
      phone: updated.customer?.phone ?? updated.guestPhone,
      title: "Booking cancelled",
      message: `Appointment ${updated.bookingReference} was cancelled.${updated.paymentStatus === "PARTIALLY_REFUNDED" ? " A refund review is required." : ""}`,
      type: "BOOKING_CANCELLATION"
    });
    return { ...updated, refundRequired: appointment.paymentStatus === "PAID" };
  }

  async complete(id: string, user: { sub: string; role: Role }) {
    const appointment = await this.get(id, user);
    if (appointment.status.toString().startsWith("CANCELLED")) throw new BadRequestException("Cancelled appointments cannot be completed.");
    const updated = await this.prisma.appointment.update({
      where: { id },
      data: { status: "COMPLETED" },
      include: this.appointmentInclude()
    });
    if (updated.customerId) {
      await this.notifications.notifyUser({
        userId: updated.customerId,
        title: "How was your visit?",
        message: `Tell us about appointment ${updated.bookingReference}.`,
        type: "REVIEW_REQUEST"
      });
    }
    return updated;
  }

  async noShow(id: string, user: { sub: string; role: Role }) {
    await this.get(id, user);
    return this.prisma.appointment.update({
      where: { id },
      data: { status: "NO_SHOW" },
      include: this.appointmentInclude()
    });
  }

  private async assertCancellationWindow(appointment: Appointment) {
    const settings = await this.prisma.bookingSetting.findFirst();
    const minutes = settings?.cancellationWindowMinutes ?? 240;
    if (addMinutes(new Date(), minutes) > appointment.startTime) {
      throw new BadRequestException("This appointment is inside the cancellation cutoff window.");
    }
  }

  private async assertRescheduleWindow(appointment: Appointment) {
    const settings = await this.prisma.bookingSetting.findFirst();
    const minutes = settings?.rescheduleWindowMinutes ?? 240;
    if (addMinutes(new Date(), minutes) > appointment.startTime) {
      throw new BadRequestException("This appointment is inside the reschedule cutoff window.");
    }
  }

  private parseStart(date: string, startTime: string) {
    return /^\d{2}:\d{2}$/.test(startTime) ? dateWithTime(date, startTime) : new Date(startTime);
  }

  private authorize(appointment: Appointment & { barber?: { userId: string } }, user: { sub: string; role: Role }) {
    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") return;
    if (appointment.customerId === user.sub) return;
    if (appointment.barber?.userId === user.sub) return;
    throw new ForbiddenException("You do not have access to this appointment.");
  }

  private bookingReference() {
    return `BB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  }

  private appointmentInclude() {
    return {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      barber: { include: { user: { select: { id: true, fullName: true, email: true, phone: true } }, branch: true } },
      branch: true,
      services: { include: { service: { include: { category: true } } } },
      payments: true,
      review: true
    } satisfies Prisma.AppointmentInclude;
  }
}
