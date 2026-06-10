import Link from "next/link";
import { Star, UserRoundCheck } from "lucide-react";
import type { BarberSummary } from "@barberbook/shared";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

export function BarberCard({ barber }: { barber: BarberSummary & { id: string; fullName?: string; user?: { fullName: string } } }) {
  const name = barber.fullName ?? barber.user?.fullName ?? "Barber";
  return (
    <Card className="overflow-hidden">
      <div className="aspect-[4/3] bg-ink/10">
        {barber.profileImage ? <img src={barber.profileImage} alt={name} className="h-full w-full object-cover" /> : null}
      </div>
      <CardContent>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold">{name}</h3>
            <p className="text-sm text-steel">{barber.branch?.name ?? "Flexible location"}</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-semibold text-brass">
            <Star className="h-4 w-4 fill-brass" />
            {Number(barber.rating).toFixed(1)}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(barber.specialties ?? []).slice(0, 3).map((item) => (
            <Badge key={item}>{item}</Badge>
          ))}
        </div>
        <p className="mt-4 text-sm text-steel">{barber.experienceYears} years behind the chair</p>
        <div className="mt-5 flex gap-2">
          <Link href={`/barbers/${barber.id}`} className="flex-1">
            <Button className="w-full" variant="secondary">
              Profile
            </Button>
          </Link>
          <Link href={`/book?barberId=${barber.id}`} className="flex-1">
            <Button className="w-full">
              <UserRoundCheck className="h-4 w-4" />
              Select
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
