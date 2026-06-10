import { Search } from "lucide-react";
import { ServiceCard } from "@/components/service-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/input";
import { api } from "@/lib/api";

export default async function ServicesPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) if (value) params.set(key, value);
  const [services, categories, barbers] = await Promise.all([api.services(`?${params}`), api.categories(), api.barbers()]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase text-brass">Services</p>
        <h1 className="mt-2 font-display text-5xl">Cuts, shaves, color, and care</h1>
      </div>
      <form className="mt-8 grid gap-4 rounded-lg border border-ink/10 bg-white p-4 md:grid-cols-5">
        <div className="md:col-span-2">
          <Label htmlFor="search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-steel" />
            <Input id="search" name="search" defaultValue={searchParams.search} className="pl-9" placeholder="Haircut, beard, fade" />
          </div>
        </div>
        <div>
          <Label htmlFor="categoryId">Category</Label>
          <Select id="categoryId" name="categoryId" defaultValue={searchParams.categoryId ?? ""}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="barberId">Barber</Label>
          <Select id="barberId" name="barberId" defaultValue={searchParams.barberId ?? ""}>
            <option value="">Any barber</option>
            {barbers.map((barber: any) => (
              <option key={barber.id} value={barber.id}>
                {barber.fullName}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="sort">Sort</Label>
          <Select id="sort" name="sort" defaultValue={searchParams.sort ?? ""}>
            <option value="">Featured</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="duration">Duration</option>
            <option value="category">Category</option>
          </Select>
        </div>
        <button className="h-11 rounded-md bg-ink px-4 text-sm font-semibold text-white md:col-start-5">Apply filters</button>
      </form>
      <div className="mt-8">
        {services.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        ) : (
          <EmptyState title="No services match" message="Adjust filters or check back after the API has been seeded." />
        )}
      </div>
    </main>
  );
}
