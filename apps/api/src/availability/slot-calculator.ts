import { addMinutes, dateWithTime, minutesToTime, overlaps, parseTimeToMinutes } from "../common/time";

export interface TimeWindow {
  start: string;
  end: string;
}

export interface DateBlock {
  start: Date;
  end: Date;
}

export interface CalculatedSlot {
  startTime: string;
  endTime: string;
  label: string;
}

export function calculateDailySlots(input: {
  date: string;
  branchWindow: TimeWindow;
  barberWindows: TimeWindow[];
  durationMinutes: number;
  blocks?: DateBlock[];
  minStartDateTime?: Date;
  stepMinutes?: number;
}) {
  const branchStart = parseTimeToMinutes(input.branchWindow.start);
  const branchEnd = parseTimeToMinutes(input.branchWindow.end);
  const step = input.stepMinutes ?? 15;
  const blocks = input.blocks ?? [];
  const slots: CalculatedSlot[] = [];

  for (const barberWindow of input.barberWindows) {
    const windowStart = Math.max(branchStart, parseTimeToMinutes(barberWindow.start));
    const windowEnd = Math.min(branchEnd, parseTimeToMinutes(barberWindow.end));

    for (let cursor = windowStart; cursor + input.durationMinutes <= windowEnd; cursor += step) {
      const start = dateWithTime(input.date, minutesToTime(cursor));
      const end = addMinutes(start, input.durationMinutes);
      if (input.minStartDateTime && start < input.minStartDateTime) continue;
      if (blocks.some((block) => overlaps(start, end, block.start, block.end))) continue;
      slots.push({
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        label: minutesToTime(cursor)
      });
    }
  }

  return dedupeSlots(slots).sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function dedupeSlots(slots: CalculatedSlot[]) {
  const seen = new Set<string>();
  return slots.filter((slot) => {
    const key = `${slot.startTime}-${slot.endTime}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
