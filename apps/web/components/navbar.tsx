"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Menu, Scissors, UserCircle, X } from "lucide-react";
import { getStoredUser, clearSession } from "@/lib/auth-client";
import { Button } from "./ui/button";

const links = [
  ["Services", "/services"],
  ["Barbers", "/barbers"],
  ["Locations", "/branches"],
  ["About", "/about"],
  ["FAQ", "/faq"]
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ role?: string; fullName?: string } | null>(null);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("barberbook-session", sync);
    return () => window.removeEventListener("barberbook-session", sync);
  }, []);

  const dashboardHref =
    user?.role === "BARBER"
      ? "/dashboard/barber"
      : user?.role === "ADMIN"
        ? "/dashboard/admin"
        : user?.role === "SUPER_ADMIN"
          ? "/dashboard/super-admin"
          : "/dashboard/customer";

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl">
          <Scissors className="h-6 w-6 text-brass" />
          BarberBook
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="text-sm text-white/80 hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Link href="/book">
            <Button size="sm">
              <CalendarDays className="h-4 w-4" />
              Book
            </Button>
          </Link>
          {user ? (
            <>
              <Link href={dashboardHref}>
                <Button size="sm" variant="secondary">
                  <UserCircle className="h-4 w-4" />
                  Dashboard
                </Button>
              </Link>
              <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" onClick={clearSession}>
                Logout
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button size="sm" variant="secondary">
                Login
              </Button>
            </Link>
          )}
        </div>
        <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 md:hidden" onClick={() => setOpen((value) => !value)}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>
      {open ? (
        <div className="border-t border-white/10 px-4 py-4 md:hidden">
          <div className="grid gap-3">
            {links.map(([label, href]) => (
              <Link key={href} href={href} className="py-2 text-white/85" onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
            <Link href="/book" onClick={() => setOpen(false)}>
              <Button className="w-full">Book Appointment</Button>
            </Link>
            <Link href={user ? dashboardHref : "/login"} onClick={() => setOpen(false)}>
              <Button className="w-full" variant="secondary">
                {user ? "Dashboard" : "Login"}
              </Button>
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
