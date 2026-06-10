import { calculateDailySlots } from "../src/availability/slot-calculator";

describe("calculateDailySlots", () => {
  it("removes slots that overlap appointments or time off", () => {
    const slots = calculateDailySlots({
      date: "2026-06-12",
      branchWindow: { start: "09:00", end: "11:00" },
      barberWindows: [{ start: "09:00", end: "11:00" }],
      durationMinutes: 30,
      stepMinutes: 30,
      blocks: [{ start: new Date("2026-06-12T09:30:00.000Z"), end: new Date("2026-06-12T10:00:00.000Z") }]
    });

    expect(slots.map((slot) => slot.label)).toEqual(["09:00", "10:00", "10:30"]);
  });

  it("prevents services from running beyond closing time", () => {
    const slots = calculateDailySlots({
      date: "2026-06-12",
      branchWindow: { start: "17:00", end: "18:00" },
      barberWindows: [{ start: "17:00", end: "18:00" }],
      durationMinutes: 45,
      stepMinutes: 15
    });

    expect(slots.map((slot) => slot.label)).toEqual(["17:00", "17:15"]);
  });
});
