import { BranchCard } from "@/components/branch-card";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/lib/api";

export default async function BranchesPage() {
  const branches = await api.branches();
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-sm font-semibold uppercase text-brass">Locations</p>
      <h1 className="mt-2 font-display text-5xl">Branches and business hours</h1>
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {branches.length ? branches.map((branch) => <BranchCard key={branch.id} branch={branch} />) : <EmptyState title="No branches" message="Seed the API to load locations." />}
      </div>
    </main>
  );
}
