import Link from "next/link";
import { BarChart3, CalendarDays, CreditCard, Heart, Settings, Star, UserRound, Users } from "lucide-react";

const icons = [UserRound, CalendarDays, CreditCard, Heart, Star, BarChart3, Users, Settings];

export function DashboardSidebar({ base, items }: { base: string; items: string[] }) {
  return (
    <aside className="rounded-lg border border-ink/10 bg-white p-3">
      <nav className="grid gap-1">
        {items.map((item, index) => {
          const Icon = icons[index % icons.length];
          const href = item === "Overview" ? base : `${base}/${slug(item)}`;
          return (
            <Link key={item} href={href} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-steel hover:bg-paper hover:text-ink">
              <Icon className="h-4 w-4 text-brass" />
              {item}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function slug(value: string) {
  return value.toLowerCase().replaceAll("/", "").replaceAll(" ", "-");
}
