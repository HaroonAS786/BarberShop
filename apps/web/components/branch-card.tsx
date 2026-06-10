import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import type { BranchSummary } from "@barberbook/shared";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

export function BranchCard({ branch }: { branch: BranchSummary }) {
  return (
    <Card>
      <CardContent>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold">{branch.name}</h3>
            <p className="mt-2 flex gap-2 text-sm text-steel">
              <MapPin className="mt-0.5 h-4 w-4 text-brass" />
              {branch.address}, {branch.city}
            </p>
            <p className="mt-2 flex gap-2 text-sm text-steel">
              <Phone className="mt-0.5 h-4 w-4 text-brass" />
              {branch.phone}
            </p>
          </div>
          <div className="hidden h-24 w-32 rounded-md bg-[linear-gradient(135deg,#171511,#b98345)] sm:block" aria-hidden />
        </div>
        <Link href={`/book?branchId=${branch.id}`}>
          <Button className="mt-5 w-full">Book at this location</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
