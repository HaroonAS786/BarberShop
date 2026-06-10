"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, CreditCard, MapPin, Scissors, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { AvailabilitySlot, BarberSummary, BookingInput, BranchSummary, ServiceSummary } from "@barberbook/shared";
import { bookingSchema } from "@barberbook/shared";
import { BookingStepper } from "@/components/booking-stepper";
import { PriceSummary } from "@/components/price-summary";
import { TimeSlotPicker } from "@/components/time-slot-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { api, apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/utils";

export default function BookingPage() {
  return (
    <Suspense fallback={<main className="px-4 py-16 text-center text-steel">Loading booking flow...</main>}>
      <BookingInner />
    </Suspense>
  );
}

function BookingInner() {
  const router = useRouter();
  const search = useSearchParams();
  const [step, setStep] = useState(0);
  const [services, setServices] = useState<ServiceSummary[]>([]);
  const [branches, setBranches] = useState<BranchSummary[]>([]);
  const [barbers, setBarbers] = useState<BarberSummary[]>([]);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [discount, setDiscount] = useState(0);
  const [confirmation, setConfirmation] = useState<any>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const form = useForm<BookingInput>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      serviceIds: search.get("serviceId") ? [search.get("serviceId") as string] : [],
      branchId: search.get("branchId") ?? "",
      barberId: search.get("barberId"),
      date: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 10),
      paymentMethod: "PAY_AT_SHOP"
    }
  });

  const values = form.watch();
  const selectedServices = useMemo(() => services.filter((service) => values.serviceIds?.includes(service.id)), [services, values.serviceIds]);
  const selectedBranch = branches.find((branch) => branch.id === values.branchId);
  const selectedBarber = barbers.find((barber) => barber.id === values.barberId);

  useEffect(() => {
    Promise.all([api.services(), api.branches(), api.barbers()]).then(([serviceData, branchData, barberData]) => {
      setServices(serviceData);
      setBranches(branchData);
      setBarbers(barberData);
    });
    const saved = sessionStorage.getItem("barberbook.booking");
    if (saved) {
      try {
        form.reset({ ...form.getValues(), ...JSON.parse(saved) });
      } catch {
        sessionStorage.removeItem("barberbook.booking");
      }
    }
    api.me()
      .then((user) => {
        form.setValue("fullName", user.fullName);
        form.setValue("email", user.email);
        form.setValue("phone", user.phone);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    sessionStorage.setItem("barberbook.booking", JSON.stringify(values));
  }, [values]);

  useEffect(() => {
    async function loadSlots() {
      setSelectedSlot(null);
      form.setValue("startTime", "");
      if (!values.branchId || !values.serviceIds?.length || !values.date) {
        setSlots([]);
        return;
      }
      setLoadingSlots(true);
      try {
        const params = new URLSearchParams({
          branchId: values.branchId,
          serviceIds: values.serviceIds.join(","),
          date: values.date
        });
        if (values.barberId) params.set("barberId", values.barberId);
        setSlots(await api.slots(params.toString()));
      } catch (error) {
        setSlots([]);
        toast.error(error instanceof Error ? error.message : "Unable to load slots");
      } finally {
        setLoadingSlots(false);
      }
    }
    void loadSlots();
  }, [values.branchId, values.barberId, values.date, values.serviceIds?.join(",")]);

  async function applyCoupon() {
    const subtotal = selectedServices.reduce((sum, service) => sum + Number(service.price), 0);
    if (!values.couponCode) return;
    try {
      const result = await apiFetch<{ discountAmount: number }>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: values.couponCode, subtotal })
      });
      setDiscount(result.discountAmount);
      toast.success("Coupon applied");
    } catch (error) {
      setDiscount(0);
      toast.error(error instanceof Error ? error.message : "Coupon failed");
    }
  }

  async function submit() {
    const result = bookingSchema.safeParse(form.getValues());
    if (!result.success) {
      result.error.issues.forEach((issue) => toast.error(issue.message));
      return;
    }
    try {
      const appointment = await api.createAppointment({
        ...result.data,
        barberId: selectedSlot?.barberId ?? result.data.barberId,
        startTime: selectedSlot?.label ?? result.data.startTime
      });
      setConfirmation(appointment);
      sessionStorage.removeItem("barberbook.booking");
      if (result.data.paymentMethod === "STRIPE") {
        const checkout = await apiFetch<{ checkoutUrl: string }>("/payments/create-checkout-session", {
          method: "POST",
          body: JSON.stringify({ appointmentId: appointment.id, type: "FULL" })
        });
        window.location.href = checkout.checkoutUrl;
      } else {
        setStep(6);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to book appointment");
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase text-brass">Booking flow</p>
        <h1 className="mt-2 font-display text-5xl">Book appointment</h1>
      </div>
      <BookingStepper activeStep={step} />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-lg border border-ink/10 bg-white p-5">
          {step === 0 ? (
            <Step title="Select service" icon={<Scissors className="h-5 w-5" />}>
              <div className="grid gap-3 md:grid-cols-2">
                {services.map((service) => {
                  const checked = values.serviceIds?.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      className={`rounded-lg border p-4 text-left transition ${checked ? "border-brass bg-brass/10" : "border-ink/10 hover:border-brass/50"}`}
                      onClick={() => {
                        const current = form.getValues("serviceIds") ?? [];
                        form.setValue("serviceIds", checked ? current.filter((id) => id !== service.id) : [...current, service.id], { shouldValidate: true });
                      }}
                    >
                      <div className="flex justify-between gap-3">
                        <strong>{service.name}</strong>
                        <span>{formatMoney(service.price)}</span>
                      </div>
                      <p className="mt-2 text-sm text-steel">{service.description}</p>
                      <Badge className="mt-3">{service.category?.name}</Badge>
                    </button>
                  );
                })}
              </div>
            </Step>
          ) : null}

          {step === 1 ? (
            <Step title="Select branch" icon={<MapPin className="h-5 w-5" />}>
              <div className="grid gap-3 md:grid-cols-3">
                {branches.map((branch) => (
                  <button
                    key={branch.id}
                    type="button"
                    className={`rounded-lg border p-4 text-left ${values.branchId === branch.id ? "border-brass bg-brass/10" : "border-ink/10"}`}
                    onClick={() => form.setValue("branchId", branch.id, { shouldValidate: true })}
                  >
                    <strong>{branch.name}</strong>
                    <p className="mt-2 text-sm text-steel">{branch.address}</p>
                    <div className="mt-3 h-20 rounded-md bg-[linear-gradient(135deg,#171511,#1f4d3a,#b98345)]" />
                    <p className="mt-3 text-sm text-steel">{branch.phone}</p>
                  </button>
                ))}
              </div>
            </Step>
          ) : null}

          {step === 2 ? (
            <Step title="Select barber" icon={<UserRound className="h-5 w-5" />}>
              <div className="grid gap-3 md:grid-cols-3">
                <button
                  type="button"
                  className={`rounded-lg border p-4 text-left ${!values.barberId ? "border-brass bg-brass/10" : "border-ink/10"}`}
                  onClick={() => form.setValue("barberId", null)}
                >
                  <strong>Any available barber</strong>
                  <p className="mt-2 text-sm text-steel">Fastest match for your service and branch.</p>
                </button>
                {barbers
                  .filter((barber) => !values.branchId || barber.branch?.id === values.branchId)
                  .map((barber) => (
                    <button
                      type="button"
                      key={barber.id}
                      className={`rounded-lg border p-4 text-left ${values.barberId === barber.id ? "border-brass bg-brass/10" : "border-ink/10"}`}
                      onClick={() => form.setValue("barberId", barber.id)}
                    >
                      <strong>{(barber as any).fullName}</strong>
                      <p className="mt-2 text-sm text-steel">{barber.specialties?.slice(0, 2).join(", ")}</p>
                      <Badge className="mt-3">{Number(barber.rating).toFixed(1)} rating</Badge>
                    </button>
                  ))}
              </div>
            </Step>
          ) : null}

          {step === 3 ? (
            <Step title="Select date and time" icon={<CalendarDays className="h-5 w-5" />}>
              <div className="mb-5 max-w-xs">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" {...form.register("date")} />
              </div>
              {loadingSlots ? <p className="text-sm text-steel">Loading available slots...</p> : <TimeSlotPicker slots={slots} selected={selectedSlot?.startTime} onSelect={(slot) => {
                setSelectedSlot(slot);
                form.setValue("startTime", slot.label, { shouldValidate: true });
                form.setValue("barberId", slot.barberId);
              }} />}
            </Step>
          ) : null}

          {step === 4 ? (
            <Step title="Customer details" icon={<UserRound className="h-5 w-5" />}>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Full name" error={form.formState.errors.fullName?.message}>
                  <Input {...form.register("fullName")} />
                </Field>
                <Field label="Phone" error={form.formState.errors.phone?.message}>
                  <Input {...form.register("phone")} />
                </Field>
                <Field label="Email" error={form.formState.errors.email?.message}>
                  <Input type="email" {...form.register("email")} />
                </Field>
                <Field label="Special instructions" error={form.formState.errors.customerNotes?.message}>
                  <Textarea {...form.register("customerNotes")} />
                </Field>
              </div>
            </Step>
          ) : null}

          {step === 5 ? (
            <Step title="Payment option" icon={<CreditCard className="h-5 w-5" />}>
              <div className="grid gap-3 md:grid-cols-2">
                {["PAY_AT_SHOP", "STRIPE"].map((method) => (
                  <button
                    key={method}
                    type="button"
                    className={`rounded-lg border p-4 text-left ${values.paymentMethod === method ? "border-brass bg-brass/10" : "border-ink/10"}`}
                    onClick={() => form.setValue("paymentMethod", method as BookingInput["paymentMethod"])}
                  >
                    <strong>{method === "STRIPE" ? "Pay online with Stripe" : "Pay at shop"}</strong>
                    <p className="mt-2 text-sm text-steel">{method === "STRIPE" ? "Full online payment." : "Confirm now and pay after your visit."}</p>
                  </button>
                ))}
              </div>
              <div className="mt-5 flex gap-2">
                <Input placeholder="Coupon code" {...form.register("couponCode")} />
                <Button type="button" variant="secondary" onClick={applyCoupon}>
                  Apply
                </Button>
              </div>
            </Step>
          ) : null}

          {step === 6 ? (
            <Step title="Confirmation" icon={<CalendarDays className="h-5 w-5" />}>
              {confirmation ? (
                <div className="rounded-lg bg-pine/10 p-5">
                  <h2 className="text-2xl font-semibold">Booking confirmed</h2>
                  <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                    <Info label="Reference" value={confirmation.bookingReference} />
                    <Info label="Date/time" value={new Date(confirmation.startTime).toLocaleString()} />
                    <Info label="Barber" value={confirmation.barber?.user?.fullName} />
                    <Info label="Branch" value={confirmation.branch?.name} />
                    <Info label="Payment" value={confirmation.paymentStatus?.replaceAll("_", " ")} />
                    <Info label="Total" value={formatMoney(confirmation.totalAmount)} />
                  </dl>
                </div>
              ) : (
                <EmptyState title="No confirmation yet" message="Complete the booking to see appointment details." />
              )}
            </Step>
          ) : null}

          <div className="mt-6 flex justify-between gap-3">
            <Button type="button" variant="secondary" disabled={step === 0} onClick={() => setStep((value) => Math.max(0, value - 1))}>
              Back
            </Button>
            {step < 5 ? (
              <Button type="button" onClick={() => setStep((value) => Math.min(6, value + 1))}>
                Continue
              </Button>
            ) : step === 5 ? (
              <Button type="button" onClick={submit}>
                Confirm booking
              </Button>
            ) : (
              <Button type="button" onClick={() => router.push("/dashboard/customer")}>
                View dashboard
              </Button>
            )}
          </div>
        </section>
        <PriceSummary services={selectedServices} discount={discount} />
      </div>
    </main>
  );
}

function Step({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-5 flex items-center gap-2">
        <span className="text-brass">{icon}</span>
        <h2 className="text-2xl font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {error ? <p className="mt-1 text-sm text-ember">{error}</p> : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="mt-1 text-steel">{value}</dd>
    </div>
  );
}
