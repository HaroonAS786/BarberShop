"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label } from "@/components/ui/input";
import { api, apiFetch } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/utils";

const items = ["Overview", "My profile", "Edit profile", "My bookings", "Booking detail", "Reschedule booking", "Cancel booking", "Payment history", "Favorite barbers", "Reviews submitted", "Notifications"];

export default function CustomerSectionPage({ params }: { params: { section: string } }) {
  const [data, setData] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    api.me().then(setProfile).catch(() => undefined);
    if (params.section.includes("payment")) api.myPayments().then(setData).catch(() => setData([]));
    else if (params.section.includes("notification")) api.notifications().then(setData).catch(() => setData([]));
    else api.myAppointments().then(setData).catch(() => setData([]));
  }, [params.section]);

  return (
    <DashboardShell role="CUSTOMER" base="/dashboard/customer" items={items} title={title(params.section)}>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">{title(params.section)}</h2>
        </CardHeader>
        <CardContent>
          {params.section.includes("profile") ? <Profile profile={profile} editable={params.section.includes("edit")} /> : null}
          {params.section.includes("booking") || params.section.includes("reschedule") || params.section.includes("cancel") ? <Bookings rows={data} /> : null}
          {params.section.includes("payment") ? <Payments rows={data} /> : null}
          {params.section.includes("notification") ? <Notifications rows={data} /> : null}
          {params.section.includes("favorite") ? <EmptyState title="No favorite barbers" message="Favorite barber management is stored in the customer profile." /> : null}
          {params.section.includes("review") ? <EmptyState title="No reviews submitted" message="Completed appointments can be reviewed from appointment detail." /> : null}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

function Profile({ profile, editable }: { profile: any; editable: boolean }) {
  if (!profile) return <EmptyState title="Profile unavailable" message="Login again to refresh profile data." />;
  if (!editable) {
    return (
      <dl className="grid gap-3 text-sm md:grid-cols-2">
        <Info label="Name" value={profile.fullName} />
        <Info label="Email" value={profile.email} />
        <Info label="Phone" value={profile.phone} />
        <Info label="Role" value={profile.role} />
      </dl>
    );
  }
  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        await apiFetch("/users/me", { method: "PATCH", auth: true, body: JSON.stringify({ fullName: form.get("fullName"), phone: form.get("phone") }) });
      }}
    >
      <div>
        <Label>Name</Label>
        <Input name="fullName" defaultValue={profile.fullName} />
      </div>
      <div>
        <Label>Phone</Label>
        <Input name="phone" defaultValue={profile.phone} />
      </div>
      <Button>Save profile</Button>
    </form>
  );
}

function Bookings({ rows }: { rows: any[] }) {
  return rows.length ? (
    <DataTable
      columns={["Reference", "Date", "Status", "Payment", "Actions"]}
      rows={rows.map((appointment) => ({
        Reference: appointment.bookingReference,
        Date: formatDateTime(appointment.startTime),
        Status: <AppointmentStatusBadge status={appointment.status} />,
        Payment: <PaymentStatusBadge status={appointment.paymentStatus} />,
        Actions: "Reschedule / cancel via API"
      }))}
    />
  ) : (
    <EmptyState title="No bookings" message="Your appointments will appear here." />
  );
}

function Payments({ rows }: { rows: any[] }) {
  return rows.length ? <DataTable columns={["Amount", "Status", "Provider"]} rows={rows.map((row) => ({ Amount: formatMoney(row.amount), Status: <PaymentStatusBadge status={row.status} />, Provider: row.provider }))} /> : <EmptyState title="No payments" message="Payment records appear after checkout." />;
}

function Notifications({ rows }: { rows: any[] }) {
  return rows.length ? <DataTable columns={["Title", "Message", "Date"]} rows={rows.map((row) => ({ Title: row.title, Message: row.message, Date: formatDateTime(row.createdAt) }))} /> : <EmptyState title="No notifications" message="Booking and payment updates will appear here." />;
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd className="text-steel">{value}</dd>
    </div>
  );
}

function title(slug: string) {
  return slug.replaceAll("-", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
