"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardSidebar } from "./dashboard-sidebar";
import { EmptyState } from "./ui/empty-state";
import { getStoredUser } from "@/lib/auth-client";

export function DashboardShell({
  role,
  base,
  items,
  title,
  children
}: {
  role: string;
  base: string;
  items: string[];
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const user = getStoredUser<{ role?: string }>();
    const ok = user?.role === role || (role === "ADMIN" && user?.role === "SUPER_ADMIN");
    setAllowed(Boolean(ok));
    if (!ok) router.push("/login");
  }, [role, router]);

  if (allowed === null) return <main className="px-4 py-16 text-center text-steel">Loading dashboard...</main>;
  if (!allowed) return <main className="px-4 py-16"><EmptyState title="Access restricted" message="Login with an account that has access to this dashboard." /></main>;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase text-brass">Dashboard</p>
        <h1 className="mt-2 font-display text-5xl">{title}</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <DashboardSidebar base={base} items={items} />
        <section>{children}</section>
      </div>
    </main>
  );
}
