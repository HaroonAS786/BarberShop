import Link from "next/link";
import { Clock, Scissors } from "lucide-react";
import type { ServiceSummary } from "@barberbook/shared";
import { minutesToLabel } from "@barberbook/shared";
import { formatMoney } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

export function ServiceCard({ service }: { service: ServiceSummary }) {
  return (
    <Card className="overflow-hidden">
      <div className="aspect-[16/10] bg-ink/10">
        {service.image ? <img src={service.image} alt={service.name} className="h-full w-full object-cover" /> : null}
      </div>
      <CardContent>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase text-brass">{service.category?.name ?? "Service"}</p>
            <h3 className="mt-1 text-xl font-semibold">{service.name}</h3>
          </div>
          {service.isFeatured ? <Badge>Featured</Badge> : null}
        </div>
        <p className="mt-3 line-clamp-2 text-sm text-steel">{service.description}</p>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-steel">
            <Clock className="h-4 w-4" />
            {minutesToLabel(Number(service.durationMinutes))}
          </span>
          <strong>{formatMoney(service.price)}</strong>
        </div>
        <div className="mt-5 flex gap-2">
          <Link href={`/services/${service.id}`} className="flex-1">
            <Button className="w-full" variant="secondary">
              Details
            </Button>
          </Link>
          <Link href={`/book?serviceId=${service.id}`} className="flex-1">
            <Button className="w-full">
              <Scissors className="h-4 w-4" />
              Book
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
