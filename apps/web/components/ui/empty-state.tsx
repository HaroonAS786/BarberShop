import { CalendarX } from "lucide-react";

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-ink/20 bg-white p-8 text-center">
      <CalendarX className="mb-3 h-8 w-8 text-brass" aria-hidden />
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-steel">{message}</p>
    </div>
  );
}
