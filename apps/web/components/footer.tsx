import Link from "next/link";
import { Scissors } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2 font-display text-2xl">
            <Scissors className="h-6 w-6 text-brass" />
            BarberBook
          </div>
          <p className="mt-3 text-sm text-white/70">Premium barber appointments with real-time availability and secure checkout.</p>
        </div>
        <div>
          <h3 className="font-semibold">Book</h3>
          <div className="mt-3 grid gap-2 text-sm text-white/70">
            <Link href="/services">Services</Link>
            <Link href="/barbers">Barbers</Link>
            <Link href="/branches">Locations</Link>
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Company</h3>
          <div className="mt-3 grid gap-2 text-sm text-white/70">
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/faq">FAQ</Link>
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Legal</h3>
          <div className="mt-3 grid gap-2 text-sm text-white/70">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
