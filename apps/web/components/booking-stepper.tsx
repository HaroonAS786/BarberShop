import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = ["Service", "Branch", "Barber", "Time", "Details", "Payment", "Confirm"];

export function BookingStepper({ activeStep }: { activeStep: number }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-7">
      {steps.map((step, index) => (
        <li
          key={step}
          className={cn(
            "flex items-center gap-2 rounded-md border border-ink/10 bg-white p-3 text-sm font-semibold",
            index === activeStep && "border-brass bg-brass/10",
            index < activeStep && "bg-pine/10 text-pine"
          )}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs text-white">
            {index < activeStep ? <Check className="h-3.5 w-3.5" /> : index + 1}
          </span>
          <span className="truncate">{step}</span>
        </li>
      ))}
    </ol>
  );
}
