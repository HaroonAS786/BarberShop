"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/input";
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

export default function AdminSectionPage({ params }: { params: { section: string } }) {
  const [rows, setRows] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    load(params.section).then(setRows).catch(() => setRows([]));
    if (params.section.includes("booking-rules")) apiFetch("/admin/settings", { auth: true }).then(setSettings).catch(() => undefined);
  }, [params.section]);

  return (
    <DashboardShell role="ADMIN" base="/dashboard/admin" items={items} title={title(params.section)}>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">{title(params.section)}</h2>
        </CardHeader>
        <CardContent>
          {params.section.includes("coupons") ? <CouponForm onCreated={() => load(params.section).then(setRows)} /> : null}
          {params.section.includes("booking-rules") ? <BookingRulesForm settings={settings} /> : null}
          {params.section.includes("website-content") ? <EmptyState title="Content blocks ready" message="Connect this section to a CMS or editable page content table." /> : null}
          {!params.section.includes("booking-rules") && !params.section.includes("website-content") ? <TableFor section={params.section} rows={rows} /> : null}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

async function load(section: string) {
  if (section.includes("services") && !section.includes("categories")) return apiFetch<any[]>("/services?includeInactive=true", { auth: true });
  if (section.includes("categories")) return apiFetch<any[]>("/service-categories?includeInactive=true", { auth: true });
  if (section.includes("barbers")) return apiFetch<any[]>("/barbers", { auth: true });
  if (section.includes("branches")) return apiFetch<any[]>("/branches?includeInactive=true", { auth: true });
  if (section.includes("appointments")) return apiFetch<any[]>("/admin/appointments", { auth: true });
  if (section.includes("customers")) return apiFetch<any[]>("/admin/customers", { auth: true });
  if (section.includes("payments")) return apiFetch<any[]>("/payments/my", { auth: true });
  if (section.includes("reviews")) return apiFetch<any[]>("/admin/reviews", { auth: true }).catch(() => []);
  if (section.includes("coupons")) return apiFetch<any[]>("/admin/coupons", { auth: true });
  if (section.includes("reports")) return apiFetch<any[]>("/admin/reports/bookings", { auth: true });
  return [];
}

function TableFor({ section, rows }: { section: string; rows: any[] }) {
  if (!rows.length) return <EmptyState title="No records" message="Seed data or create records to populate this section." />;
  if (section.includes("appointments")) {
    return (
      <DataTable
        columns={["Reference", "Date", "Status", "Payment", "Total"]}
        rows={rows.map((row) => ({ Reference: row.bookingReference, Date: formatDateTime(row.startTime), Status: <AppointmentStatusBadge status={row.status} />, Payment: <PaymentStatusBadge status={row.paymentStatus} />, Total: formatMoney(row.totalAmount) }))}
      />
    );
  }
  if (section.includes("coupons")) {
    return <DataTable columns={["Code", "Discount", "Usage", "Status"]} rows={rows.map((row) => ({ Code: row.code, Discount: `${row.discountValue} ${row.discountType}`, Usage: `${row.usedCount}/${row.maxUsage ?? "∞"}`, Status: row.status }))} />;
  }
  if (section.includes("reports")) {
    return <DataTable columns={["Status", "Count"]} rows={rows.map((row) => ({ Status: row.status, Count: row._count }))} />;
  }
  return <DataTable columns={["Name", "Status", "Created"]} rows={rows.map((row) => ({ Name: row.name ?? row.fullName ?? row.user?.fullName ?? row.code, Status: row.status ?? (row.isAvailable ? "ACTIVE" : "INACTIVE"), Created: row.createdAt ? formatDateTime(row.createdAt) : "-" }))} />;
}

function CouponForm({ onCreated }: { onCreated: () => void }) {
  return (
    <form
      className="mb-6 grid gap-4 rounded-lg bg-paper p-4 md:grid-cols-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        await apiFetch("/admin/coupons", {
          method: "POST",
          auth: true,
          body: JSON.stringify({
            code: form.get("code"),
            discountType: form.get("discountType"),
            discountValue: Number(form.get("discountValue")),
            maxUsage: Number(form.get("maxUsage"))
          })
        });
        toast.success("Coupon created");
        onCreated();
      }}
    >
      <div>
        <Label>Code</Label>
        <Input name="code" placeholder="SUMMER15" />
      </div>
      <div>
        <Label>Type</Label>
        <Select name="discountType">
          <option value="PERCENTAGE">Percentage</option>
          <option value="FIXED">Fixed</option>
        </Select>
      </div>
      <div>
        <Label>Value</Label>
        <Input name="discountValue" type="number" />
      </div>
      <div>
        <Label>Max usage</Label>
        <Input name="maxUsage" type="number" defaultValue="100" />
      </div>
      <Button className="md:col-span-4">Create coupon</Button>
    </form>
  );
}

function BookingRulesForm({ settings }: { settings: any }) {
  return (
    <form
      className="grid max-w-2xl gap-4 md:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        await apiFetch("/admin/settings", {
          method: "PATCH",
          auth: true,
          body: JSON.stringify({
            minimumNoticeMinutes: Number(form.get("minimumNoticeMinutes")),
            maxAdvanceBookingDays: Number(form.get("maxAdvanceBookingDays")),
            cancellationWindowMinutes: Number(form.get("cancellationWindowMinutes")),
            rescheduleWindowMinutes: Number(form.get("rescheduleWindowMinutes")),
            depositPercentage: Number(form.get("depositPercentage")),
            guestBookingEnabled: form.get("guestBookingEnabled") === "on"
          })
        });
        toast.success("Booking rules saved");
      }}
    >
      {[
        ["minimumNoticeMinutes", "Minimum notice"],
        ["maxAdvanceBookingDays", "Advance window"],
        ["cancellationWindowMinutes", "Cancellation cutoff"],
        ["rescheduleWindowMinutes", "Reschedule cutoff"],
        ["depositPercentage", "Deposit percent"]
      ].map(([name, label]) => (
        <div key={name}>
          <Label>{label}</Label>
          <Input name={name} type="number" defaultValue={settings?.[name] ?? 0} />
        </div>
      ))}
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input name="guestBookingEnabled" type="checkbox" defaultChecked={settings?.guestBookingEnabled ?? true} />
        Guest booking enabled
      </label>
      <Button className="md:col-span-2">Save rules</Button>
    </form>
  );
}

function title(slug: string) {
  return slug.replaceAll("-", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
