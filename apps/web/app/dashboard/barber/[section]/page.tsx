"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import { AppointmentStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { api, apiFetch } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/utils";

const items = ["Overview", "Today’s appointments", "Upcoming appointments", "Appointment detail", "Manage availability", "Add time off", "View customer notes", "Earnings summary"];

export default function BarberSectionPage({ params }: { params: { section: string } }) {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    api.myAppointments().then(setAppointments).catch(() => setAppointments([]));
    api.me().then(setProfile).catch(() => undefined);
  }, []);

  return (
    <DashboardShell role="BARBER" base="/dashboard/barber" items={items} title={title(params.section)}>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">{title(params.section)}</h2>
        </CardHeader>
        <CardContent>
          {params.section.includes("availability") ? <AvailabilityForm barberId={profile?.barberProfile?.id} /> : null}
          {params.section.includes("time-off") ? <TimeOffForm barberId={profile?.barberProfile?.id} /> : null}
          {params.section.includes("earning") ? <Earnings appointments={appointments} /> : null}
          {!params.section.includes("availability") && !params.section.includes("time-off") && !params.section.includes("earning") ? (
            <Appointments rows={filterRows(params.section, appointments)} notes={params.section.includes("notes")} />
          ) : null}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

function Appointments({ rows, notes = false }: { rows: any[]; notes?: boolean }) {
  return rows.length ? (
    <DataTable
      columns={notes ? ["Reference", "Customer", "Notes", "Status"] : ["Reference", "Date", "Customer", "Status", "Total"]}
      rows={rows.map((appointment) =>
        notes
          ? {
              Reference: appointment.bookingReference,
              Customer: appointment.customer?.fullName ?? appointment.guestName,
              Notes: appointment.customerNotes ?? "-",
              Status: <AppointmentStatusBadge status={appointment.status} />
            }
          : {
              Reference: appointment.bookingReference,
              Date: formatDateTime(appointment.startTime),
              Customer: appointment.customer?.fullName ?? appointment.guestName,
              Status: <AppointmentStatusBadge status={appointment.status} />,
              Total: formatMoney(appointment.totalAmount)
            }
      )}
    />
  ) : (
    <EmptyState title="No appointments" message="No matching appointment records." />
  );
}

function AvailabilityForm({ barberId }: { barberId?: string }) {
  return (
    <form
      className="grid max-w-xl gap-4 md:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!barberId) return toast.error("Barber profile unavailable");
        const form = new FormData(event.currentTarget);
        await apiFetch("/availability/barber", {
          method: "POST",
          auth: true,
          body: JSON.stringify({ barberId, dayOfWeek: Number(form.get("dayOfWeek")), startTime: form.get("startTime"), endTime: form.get("endTime") })
        });
        toast.success("Availability saved");
      }}
    >
      <div>
        <Label>Day</Label>
        <Select name="dayOfWeek">
          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, index) => (
            <option key={day} value={index}>
              {day}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Start</Label>
        <Input name="startTime" defaultValue="09:00" />
      </div>
      <div>
        <Label>End</Label>
        <Input name="endTime" defaultValue="18:00" />
      </div>
      <Button className="self-end">Save availability</Button>
    </form>
  );
}

function TimeOffForm({ barberId }: { barberId?: string }) {
  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!barberId) return toast.error("Barber profile unavailable");
        const form = new FormData(event.currentTarget);
        await apiFetch("/time-off", {
          method: "POST",
          auth: true,
          body: JSON.stringify({ barberId, startDateTime: form.get("startDateTime"), endDateTime: form.get("endDateTime"), reason: form.get("reason") })
        });
        toast.success("Time off saved");
      }}
    >
      <div>
        <Label>Start</Label>
        <Input name="startDateTime" type="datetime-local" />
      </div>
      <div>
        <Label>End</Label>
        <Input name="endDateTime" type="datetime-local" />
      </div>
      <div>
        <Label>Reason</Label>
        <Textarea name="reason" />
      </div>
      <Button>Save time off</Button>
    </form>
  );
}

function Earnings({ appointments }: { appointments: any[] }) {
  const completed = appointments.filter((appointment) => appointment.status === "COMPLETED");
  return (
    <div className="text-3xl font-semibold">
      {formatMoney(completed.reduce((sum, appointment) => sum + Number(appointment.totalAmount), 0))}
      <p className="mt-2 text-sm font-normal text-steel">{completed.length} completed appointments</p>
    </div>
  );
}

function filterRows(section: string, appointments: any[]) {
  const today = new Date().toISOString().slice(0, 10);
  if (section.includes("today")) return appointments.filter((appointment) => appointment.startTime?.slice(0, 10) === today);
  if (section.includes("upcoming")) return appointments.filter((appointment) => new Date(appointment.startTime) > new Date());
  return appointments;
}

function title(slug: string) {
  return slug.replaceAll("-", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
