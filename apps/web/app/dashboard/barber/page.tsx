"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { AppointmentStatusBadge } from "@/components/status-badges";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/utils";

const items = ["Overview", "Today’s appointments", "Upcoming appointments", "Appointment detail", "Manage availability", "Add time off", "View customer notes", "Earnings summary"];

export default function BarberDashboardPage() {
  const [appointments, setAppointments] = useState<any[]>([]);

  useEffect(() => {
    api.myAppointments().then(setAppointments).catch(() => setAppointments([]));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todaysAppointments = appointments.filter((appointment) => appointment.startTime?.slice(0, 10) === today);
  const earnings = appointments.filter((appointment) => appointment.status === "COMPLETED").reduce((sum, appointment) => sum + Number(appointment.totalAmount), 0);

  return (
    <DashboardShell role="BARBER" base="/dashboard/barber" items={items} title="Barber dashboard">
      <div className="grid gap-5">
        <div className="grid gap-4 md:grid-cols-3">
          <Metric label="Today" value={todaysAppointments.length} />
          <Metric label="Upcoming" value={appointments.filter((appointment) => new Date(appointment.startTime) > new Date()).length} />
          <Metric label="Completed earnings" value={formatMoney(earnings)} />
        </div>
        <Appointments rows={todaysAppointments.length ? todaysAppointments : appointments.slice(0, 8)} />
      </div>
    </DashboardShell>
  );
}

function Appointments({ rows }: { rows: any[] }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold">Appointments</h2>
      </CardHeader>
      <CardContent>
        {rows.length ? (
          <DataTable
            columns={["Reference", "Date", "Customer", "Status", "Total"]}
            rows={rows.map((appointment) => ({
              Reference: appointment.bookingReference,
              Date: formatDateTime(appointment.startTime),
              Customer: appointment.customer?.fullName ?? appointment.guestName,
              Status: <AppointmentStatusBadge status={appointment.status} />,
              Total: formatMoney(appointment.totalAmount)
            }))}
          />
        ) : (
          <EmptyState title="No appointments" message="Appointments assigned to you will appear here." />
        )}
      </CardContent>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card>
      <CardContent>
        <p className="text-sm text-steel">{label}</p>
        <p className="mt-2 text-3xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
