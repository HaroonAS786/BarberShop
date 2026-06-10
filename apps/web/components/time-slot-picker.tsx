"use client";

import type { AvailabilitySlot } from "@barberbook/shared";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { EmptyState } from "./ui/empty-state";

export function TimeSlotPicker({
  slots,
  selected,
  onSelect
}: {
  slots: AvailabilitySlot[];
  selected?: string;
  onSelect: (slot: AvailabilitySlot) => void;
}) {
  if (!slots.length) return <EmptyState title="No slots found" message="Try another date, branch, barber, or service combination." />;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {slots.map((slot) => (
        <Button
          key={`${slot.barberId}-${slot.startTime}`}
          type="button"
          variant={selected === slot.startTime ? "primary" : "secondary"}
          className={cn("h-auto flex-col items-start py-3 text-left")}
          onClick={() => onSelect(slot)}
        >
          <span>{slot.label}</span>
          <span className="text-xs font-normal opacity-75">{slot.barberName}</span>
        </Button>
      ))}
    </div>
  );
}
