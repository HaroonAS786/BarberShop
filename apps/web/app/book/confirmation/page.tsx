import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function BookingConfirmationPage({ searchParams }: { searchParams: { appointmentId?: string; mockPayment?: string } }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card>
        <CardContent className="text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-pine" />
          <h1 className="mt-4 font-display text-5xl">Appointment received</h1>
          <p className="mt-4 text-steel">
            {searchParams.mockPayment
              ? "Mock checkout is enabled for local development. The appointment is ready for webhook/payment testing."
              : "Payment confirmation may take a moment if the Stripe webhook is still processing."}
          </p>
          {searchParams.appointmentId ? <p className="mt-4 rounded-md bg-paper p-3 text-sm text-steel">Appointment ID: {searchParams.appointmentId}</p> : null}
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/dashboard/customer">
              <Button>Dashboard</Button>
            </Link>
            <Link href="/services">
              <Button variant="secondary">Book another</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
