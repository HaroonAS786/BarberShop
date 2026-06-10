import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { addMinutes, toDateOnly } from "../common/time";
import { PrismaService } from "../prisma/prisma.service";
import { calculateDailySlots, DateBlock } from "./slot-calculator";
import { GetSlotsDto, HolidayDto, TimeOffDto, UpsertBarberAvailabilityDto } from "./dto/availability.dto";

const blockingAppointmentStatuses = ["PENDING", "CONFIRMED", "RESCHEDULED"] as const;

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async getSlots(dto: GetSlotsDto) {
    const serviceIds = dto.serviceIds.split(",").map((id) => id.trim()).filter(Boolean);
    if (!serviceIds.length) throw new BadRequestException("At least one service is required.");

    const branch = await this.prisma.branch.findUnique({
      where: { id: dto.branchId },
      include: { businessHours: true }
    });
    if (!branch || branch.status !== "ACTIVE") throw new NotFoundException("Branch is unavailable.");

    const selectedDate = toDateOnly(dto.date);
    const today = toDateOnly(new Date());
    if (selectedDate < today) throw new BadRequestException("Choose a future date.");

    const settings = await this.prisma.bookingSetting.findFirst();
    const minimumNoticeMinutes = settings?.minimumNoticeMinutes ?? 120;
    const maxAdvanceBookingDays = settings?.maxAdvanceBookingDays ?? 30;
    const latestDate = addMinutes(today, maxAdvanceBookingDays * 24 * 60);
    if (selectedDate > latestDate) throw new BadRequestException(`Bookings are only available ${maxAdvanceBookingDays} days in advance.`);

    const holiday = await this.prisma.holiday.findUnique({
      where: { branchId_date: { branchId: dto.branchId, date: selectedDate } }
    });
    if (holiday?.isClosed) return [];

    const dayOfWeek = selectedDate.getUTCDay();
    const branchHour = branch.businessHours.find((hour) => hour.dayOfWeek === dayOfWeek);
    if (!branchHour || branchHour.isClosed) return [];

    const services = await this.prisma.service.findMany({ where: { id: { in: serviceIds }, status: "ACTIVE" } });
    if (services.length !== serviceIds.length) throw new BadRequestException("One or more services are unavailable.");
    const durationMinutes = services.reduce((sum, service) => sum + service.durationMinutes + service.bufferMinutes, 0);

    const barberWhere: Prisma.BarberProfileWhereInput = {
      id: dto.barberId || undefined,
      branchId: dto.branchId,
      isAvailable: true,
      user: { status: "ACTIVE" },
      AND: serviceIds.map((serviceId) => ({ services: { some: { serviceId } } }))
    };
    const barbers = await this.prisma.barberProfile.findMany({
      where: barberWhere,
      include: { user: true, availability: { where: { dayOfWeek, isAvailable: true } } },
      orderBy: [{ rating: "desc" }, { experienceYears: "desc" }, { user: { fullName: "asc" } }]
    });
    if (!barbers.length) return [];

    const dayStart = new Date(`${dto.date}T00:00:00.000Z`);
    const dayEnd = new Date(`${dto.date}T23:59:59.999Z`);
    const minStartDateTime = addMinutes(new Date(), minimumNoticeMinutes);

    const allSlots = await Promise.all(
      barbers.map(async (barber) => {
        const [appointments, timeOff] = await Promise.all([
          this.prisma.appointment.findMany({
            where: {
              barberId: barber.id,
              startTime: { lt: dayEnd },
              endTime: { gt: dayStart },
              status: { in: [...blockingAppointmentStatuses] }
            }
          }),
          this.prisma.timeOff.findMany({
            where: {
              barberId: barber.id,
              startDateTime: { lt: dayEnd },
              endDateTime: { gt: dayStart }
            }
          })
        ]);
        const blocks: DateBlock[] = [
          ...appointments.map((appointment) => ({ start: appointment.startTime, end: appointment.endTime })),
          ...timeOff.map((leave) => ({ start: leave.startDateTime, end: leave.endDateTime }))
        ];
        const slots = calculateDailySlots({
          date: dto.date,
          branchWindow: { start: branchHour.openTime, end: branchHour.closeTime },
          barberWindows: barber.availability.map((item) => ({ start: item.startTime, end: item.endTime })),
          durationMinutes,
          blocks,
          minStartDateTime
        });
        return slots.map((slot) => ({
          ...slot,
          barberId: barber.id,
          barberName: barber.user.fullName
        }));
      })
    );

    return allSlots.flat().sort((a, b) => a.startTime.localeCompare(b.startTime) || a.barberName.localeCompare(b.barberName));
  }

  createBarberAvailability(dto: UpsertBarberAvailabilityDto) {
    return this.prisma.barberAvailability.create({
      data: { ...dto, isAvailable: dto.isAvailable ?? true }
    });
  }

  updateBarberAvailability(id: string, dto: Partial<UpsertBarberAvailabilityDto>) {
    return this.prisma.barberAvailability.update({ where: { id }, data: dto });
  }

  createTimeOff(dto: TimeOffDto) {
    return this.prisma.timeOff.create({
      data: {
        barberId: dto.barberId,
        startDateTime: new Date(dto.startDateTime),
        endDateTime: new Date(dto.endDateTime),
        reason: dto.reason
      }
    });
  }

  listHolidays(branchId?: string) {
    return this.prisma.holiday.findMany({
      where: { branchId },
      orderBy: { date: "asc" },
      include: { branch: true }
    });
  }

  createHoliday(dto: HolidayDto) {
    return this.prisma.holiday.upsert({
      where: { branchId_date: { branchId: dto.branchId, date: toDateOnly(dto.date) } },
      create: { branchId: dto.branchId, date: toDateOnly(dto.date), reason: dto.reason, isClosed: dto.isClosed ?? true },
      update: { reason: dto.reason, isClosed: dto.isClosed ?? true }
    });
  }
}
