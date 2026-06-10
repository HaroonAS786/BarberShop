import { Badge } from "./ui/badge";

const appointmentColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-900",
  CONFIRMED: "bg-pine/10 text-pine",
  CANCELLED_BY_CUSTOMER: "bg-ember/10 text-ember",
  CANCELLED_BY_ADMIN: "bg-ember/10 text-ember",
  RESCHEDULED: "bg-blue-100 text-blue-900",
  COMPLETED: "bg-ink text-white",
  NO_SHOW: "bg-stone-200 text-stone-800"
};

const paymentColors: Record<string, string> = {
  UNPAID: "bg-stone-100 text-stone-800",
  PENDING: "bg-yellow-100 text-yellow-900",
  PAID: "bg-pine/10 text-pine",
  FAILED: "bg-ember/10 text-ember",
  REFUNDED: "bg-blue-100 text-blue-900",
  PARTIALLY_REFUNDED: "bg-blue-100 text-blue-900"
};

export function AppointmentStatusBadge({ status }: { status: string }) {
  return <Badge className={appointmentColors[status] ?? ""}>{status.replaceAll("_", " ")}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return <Badge className={paymentColors[status] ?? ""}>{status.replaceAll("_", " ")}</Badge>;
}
