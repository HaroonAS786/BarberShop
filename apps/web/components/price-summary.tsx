import { ServiceSummary, minutesToLabel } from "@barberbook/shared";
import { formatMoney } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "./ui/card";

export function PriceSummary({
  services,
  discount = 0
}: {
  services: ServiceSummary[];
  discount?: number;
}) {
  const subtotal = services.reduce((sum, service) => sum + Number(service.price), 0);
  const duration = services.reduce((sum, service) => sum + Number(service.durationMinutes) + Number(service.bufferMinutes ?? 0), 0);
  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader>
        <h2 className="font-semibold">Booking summary</h2>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3">
          {services.length ? (
            services.map((service) => (
              <div key={service.id} className="flex justify-between gap-3 text-sm">
                <span>{service.name}</span>
                <strong>{formatMoney(service.price)}</strong>
              </div>
            ))
          ) : (
            <p className="text-sm text-steel">Select services to see price and duration.</p>
          )}
        </div>
        <div className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between">
            <span>Duration</span>
            <strong>{minutesToLabel(duration)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Subtotal</span>
            <strong>{formatMoney(subtotal)}</strong>
          </div>
          {discount > 0 ? (
            <div className="flex justify-between text-pine">
              <span>Discount</span>
              <strong>-{formatMoney(discount)}</strong>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-ink/10 pt-3 text-base">
            <span>Total</span>
            <strong>{formatMoney(Math.max(0, subtotal - discount))}</strong>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
