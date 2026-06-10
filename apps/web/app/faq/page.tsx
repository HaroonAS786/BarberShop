const faqs = [
  ["Can I choose any barber?", "Yes. Pick a specific barber or choose any available barber during booking."],
  ["Can I pay at the shop?", "Yes. Shops can accept pay-at-shop, Stripe checkout, deposits, or full payment."],
  ["Can I reschedule?", "Yes, as long as the appointment is outside the configured reschedule cutoff."]
];

export default function FAQPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-5xl">FAQ</h1>
      <div className="mt-8 grid gap-4">
        {faqs.map(([question, answer]) => (
          <section key={question} className="rounded-lg border border-ink/10 bg-white p-5">
            <h2 className="font-semibold">{question}</h2>
            <p className="mt-2 text-sm leading-6 text-steel">{answer}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
