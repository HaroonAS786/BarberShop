import Link from "next/link";
import { ArrowRight, CalendarCheck, CreditCard, ShieldCheck, type LucideIcon } from "lucide-react";
import { BarberCard } from "@/components/barber-card";
import { BranchCard } from "@/components/branch-card";
import { ServiceCard } from "@/components/service-card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default async function HomePage() {
  const [services, barbers, branches] = await Promise.all([api.services("?sort=featured"), api.barbers("?sort=rating"), api.branches()]);
  const highlights: Array<{ title: string; copy: string; Icon: LucideIcon }> = [
    { title: "Live availability", copy: "Slots respect branch hours, leave, holidays, buffers, and existing bookings.", Icon: CalendarCheck },
    { title: "Flexible payment", copy: "Stripe Checkout, deposits, full payment, coupons, or pay-at-shop.", Icon: CreditCard },
    { title: "Protected dashboards", copy: "Role-based access for customers, barbers, admins, and super admins.", Icon: ShieldCheck }
  ];

  return (
    <main>
      <section className="hero-image min-h-[calc(100vh-4rem)] text-white">
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase text-brass">BarberBook appointments</p>
            <h1 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">BarberBook</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-white/80">
              Choose a service, select a barber, reserve a real open slot, and pay online or at the chair.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/book">
                <Button size="lg">
                  Book Appointment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/services">
                <Button size="lg" variant="secondary">
                  View Services
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="-mt-20 px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
          {highlights.map(({ title, copy, Icon }) => (
            <div key={title} className="rounded-lg bg-white p-5 shadow-soft">
              <Icon className="h-7 w-7 text-brass" />
              <h2 className="mt-4 font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-steel">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase text-brass">Featured services</p>
              <h2 className="mt-2 font-display text-4xl">Popular chair time</h2>
            </div>
            <Link href="/services" className="hidden text-sm font-semibold text-brass sm:block">
              All services
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {services.slice(0, 3).map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ink px-4 py-14 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase text-brass">Team</p>
          <h2 className="mt-2 font-display text-4xl">Choose your barber</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {barbers.slice(0, 3).map((barber) => (
              <div key={barber.id} className="text-ink">
                <BarberCard barber={barber as any} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase text-brass">Locations</p>
          <h2 className="mt-2 font-display text-4xl">Book near you</h2>
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {branches.slice(0, 3).map((branch) => (
              <BranchCard key={branch.id} branch={branch} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
