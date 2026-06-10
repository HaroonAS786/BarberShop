import Link from "next/link";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default async function BarberProfilePage({ params }: { params: { id: string } }) {
  const barber = await api.barber(params.id);
  if (!barber) return <main className="px-4 py-20 text-center">Barber not found.</main>;
  const name = barber.fullName ?? barber.user?.fullName;
  return (
    <main className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
      <img src={barber.profileImage} alt={name} className="aspect-[4/5] w-full rounded-lg object-cover shadow-soft" />
      <section>
        <p className="text-sm font-semibold uppercase text-brass">{barber.branch?.name}</p>
        <h1 className="mt-2 font-display text-5xl">{name}</h1>
        <p className="mt-4 text-lg leading-8 text-steel">{barber.bio}</p>
        <div className="mt-5 flex items-center gap-2 font-semibold text-brass">
          <Star className="h-5 w-5 fill-brass" />
          {Number(barber.rating).toFixed(1)} rating
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {barber.specialties?.map((item: string) => (
            <Badge key={item}>{item}</Badge>
          ))}
        </div>
        <Link href={`/book?barberId=${barber.id}`}>
          <Button className="mt-8" size="lg">
            Book with {name?.split(" ")[0]}
          </Button>
        </Link>
      </section>
    </main>
  );
}
