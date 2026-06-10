export default function AboutPage() {
  return <ContentPage title="About BarberBook" copy="BarberBook is a premium barber booking experience built for real shops: clear services, trusted staff, real availability, secure checkout, and operational dashboards." />;
}

function ContentPage({ title, copy }: { title: string; copy: string }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold uppercase text-brass">BarberBook</p>
      <h1 className="mt-2 font-display text-5xl">{title}</h1>
      <p className="mt-6 text-lg leading-8 text-steel">{copy}</p>
    </main>
  );
}
