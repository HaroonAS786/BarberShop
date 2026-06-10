"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/status-badges";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/utils";

const items = ["Overview", "My profile", "Edit profile", "My bookings", "Payment history", "Favorite barbers", "Reviews submitted", "Notifications"];

export default function CustomerDashboardPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    api.myAppointments().then(setAppointments).catch(() => setAppointments([]));
    api.myPayments().then(setPayments).catch(() => setPayments([]));
    api.notifications().then(setNotifications).catch(() => setNotifications([]));
  }, []);

  return (
    <DashboardShell role="CUSTOMER" base="/dashboard/customer" items={items} title="Customer dashboard">
      <div className="grid gap-5">
        <div className="grid gap-4 md:grid-cols-3">
          <Metric label="Bookings" value={appointments.length} />
          <Metric label="Payments" value={payments.length} />
          <Metric label="Notifications" value={notifications.length} />
        </div>
        <Card>
          <CardHeader>
            <h2 className="font-semibold">My bookings</h2>
          </CardHeader>
          <CardContent>
            {appointments.length ? (
              <DataTable
                columns={["Reference", "Date", "Barber", "Status", "Payment", "Total"]}
                rows={appointments.map((appointment) => ({
                  Reference: appointment.bookingReference,
                  Date: formatDateTime(appointment.startTime),
                  Barber: appointment.barber?.user?.fullName,
                  Status: <AppointmentStatusBadge status={appointment.status} />,
                  Payment: <PaymentStatusBadge status={appointment.paymentStatus} />,
                  Total: formatMoney(appointment.totalAmount)
                }))}
              />
            ) : (
              <EmptyState title="No bookings yet" message="Book a service to populate your dashboard." />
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
