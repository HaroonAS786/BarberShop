import { BarberCard } from "@/components/barber-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/input";
import { api } from "@/lib/api";

export default async function BarbersPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) if (value) params.set(key, value);
  const [barbers, branches] = await Promise.all([api.barbers(`?${params}`), api.branches()]);
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-sm font-semibold uppercase text-brass">Team</p>
      <h1 className="mt-2 font-display text-5xl">Find your barber</h1>
      <form className="mt-8 grid gap-4 rounded-lg border border-ink/10 bg-white p-4 md:grid-cols-4">
        <div>
          <Label htmlFor="search">Search</Label>
          <Input id="search" name="search" defaultValue={searchParams.search} placeholder="Name or style" />
        </div>
        <div>
          <Label htmlFor="branchId">Branch</Label>
          <Select id="branchId" name="branchId" defaultValue={searchParams.branchId ?? ""}>
            <option value="">All branches</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="sort">Sort</Label>
          <Select id="sort" name="sort" defaultValue={searchParams.sort ?? ""}>
            <option value="rating">Rating</option>
            <option value="availability">Availability</option>
            <option value="experience">Experience</option>
            <option value="name">Name</option>
          </Select>
        </div>
        <button className="h-11 self-end rounded-md bg-ink px-4 text-sm font-semibold text-white">Apply filters</button>
      </form>
      <div className="mt-8">
        {barbers.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {barbers.map((barber) => (
              <BarberCard key={barber.id} barber={barber as any} />
            ))}
          </div>
        ) : (
          <EmptyState title="No barbers match" message="Try a different branch, sort, or search term." />
        )}
      </div>
    </main>
  );
}
