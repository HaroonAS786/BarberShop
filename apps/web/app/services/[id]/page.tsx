import Link from "next/link";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/utils";
import { minutesToLabel } from "@barberbook/shared";

export default async function ServiceDetailPage({ params }: { params: { id: string } }) {
  const service = await api.service(params.id);
  if (!service) return <main className="px-4 py-20 text-center">Service not found.</main>;
  return (
    <main className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
      <div>
        <img src={service.image} alt={service.name} className="aspect-[16/11] w-full rounded-lg object-cover shadow-soft" />
      </div>
      <div>
        <Badge>{service.category?.name}</Badge>
        <h1 className="mt-4 font-display text-5xl">{service.name}</h1>
        <p className="mt-4 text-lg leading-8 text-steel">{service.description}</p>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-brass" />
            {minutesToLabel(service.durationMinutes)}
          </span>
          <strong>{formatMoney(service.price)}</strong>
        </div>
        <Link href={`/book?serviceId=${service.id}`}>
          <Button className="mt-8" size="lg">
            Book this service
          </Button>
        </Link>
      </div>
    </main>
  );
}
