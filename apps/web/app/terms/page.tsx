export default function TermsPage() {
  return <LegalPage title="Terms and conditions" copy="Appointments are subject to shop booking rules, cancellation windows, reschedule windows, and payment policies configured by administrators." />;
}

function LegalPage({ title, copy }: { title: string; copy: string }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-5xl">{title}</h1>
      <p className="mt-6 text-lg leading-8 text-steel">{copy}</p>
    </main>
  );
}
