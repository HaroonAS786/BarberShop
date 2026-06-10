import { ConflictException } from "@nestjs/common";
import { AppointmentsService } from "../src/appointments/appointments.service";

describe("AppointmentsService", () => {
  it("rejects a selected slot that disappeared before booking", async () => {
    const prisma = {
      bookingSetting: { findFirst: jest.fn().mockResolvedValue({ guestBookingEnabled: true }) },
      service: {
        findMany: jest.fn().mockResolvedValue([{ id: "svc", durationMinutes: 30, bufferMinutes: 0, price: 40 }])
      }
    };
    const availability = { getSlots: jest.fn().mockResolvedValue([]) };
    const service = new AppointmentsService(prisma as any, availability as any, {} as any, {} as any);

    await expect(
      service.create({
        serviceIds: ["svc"],
        branchId: "branch",
        date: "2026-06-12",
        startTime: "09:00",
        fullName: "Jordan Client",
        phone: "+15550000003",
        email: "customer@example.com",
        paymentMethod: "PAY_AT_SHOP"
      })
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
