"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/status-badges";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { apiFetch } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/utils";

const items = [
  "Overview",
  "Manage services",
  "Manage service categories",
  "Manage barbers/staff",
  "Manage branches",
  "Manage appointments",
  "Manage customers",
  "Manage payments",
  "Manage reviews",
  "Manage coupons/promotions",
  "Manage business hours",
  "Manage holidays",
  "Manage booking rules",
  "Manage website content",
  "Reports"
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>({});
  const [appointments, setAppointments] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/admin/reports/dashboard", { auth: true }).then(setStats).catch(() => setStats({}));
    apiFetch<any[]>("/admin/appointments", { auth: true }).then(setAppointments).catch(() => setAppointments([]));
  }, []);

  return (
    <DashboardShell role="ADMIN" base="/dashboard/admin" items={items} title="Admin dashboard">
      <div className="grid gap-5">
        <div className="grid gap-4 md:grid-cols-4">
          <Metric label="Appointments" value={stats.appointments ?? 0} />
          <Metric label="Revenue" value={formatMoney(stats.revenue ?? 0)} />
          <Metric label="Customers" value={stats.customers ?? 0} />
          <Metric label="Active barbers" value={stats.activeBarbers ?? 0} />
        </div>
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Recent appointments</h2>
          </CardHeader>
          <CardContent>
            {appointments.length ? (
              <DataTable
                columns={["Reference", "Date", "Customer", "Status", "Payment", "Total"]}
                rows={appointments.slice(0, 12).map((appointment) => ({
                  Reference: appointment.bookingReference,
                  Date: formatDateTime(appointment.startTime),
                  Customer: appointment.customer?.fullName ?? appointment.guestName,
                  Status: <AppointmentStatusBadge status={appointment.status} />,
                  Payment: <PaymentStatusBadge status={appointment.paymentStatus} />,
                  Total: formatMoney(appointment.totalAmount)
                }))}
              />
            ) : (
              <EmptyState title="No appointments" message="Seed or create appointments to see admin activity." />
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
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
