"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

const items = ["Overview", "Manage admins", "Manage global settings", "View system logs", "Manage platform-level configurations"];

export default function SuperAdminDashboardPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    refresh();
  }, []);

  function refresh() {
    apiFetch<any[]>("/admin/admins", { auth: true }).then(setAdmins).catch(() => setAdmins([]));
    apiFetch<any[]>("/admin/audit-logs", { auth: true }).then(setLogs).catch(() => setLogs([]));
  }

  return (
    <DashboardShell role="SUPER_ADMIN" base="/dashboard/super-admin" items={items} title="Super admin">
      <div className="grid gap-5">
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Manage admins</h2>
          </CardHeader>
          <CardContent>
            <form
              className="mb-6 grid gap-4 rounded-lg bg-paper p-4 md:grid-cols-5"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                await apiFetch("/admin/admins", {
                  method: "POST",
                  auth: true,
                  body: JSON.stringify({
                    fullName: form.get("fullName"),
                    email: form.get("email"),
                    phone: form.get("phone"),
                    password: form.get("password"),
                    role: form.get("role")
                  })
                });
                toast.success("Admin created");
                refresh();
              }}
            >
              <Field name="fullName" label="Name" />
              <Field name="email" label="Email" />
              <Field name="phone" label="Phone" />
              <Field name="password" label="Password" type="password" />
              <div>
                <Label>Role</Label>
                <Select name="role">
                  <option value="ADMIN">Admin</option>
                  <option value="SUPER_ADMIN">Super admin</option>
                </Select>
              </div>
              <Button className="md:col-span-5">Create admin</Button>
            </form>
            {admins.length ? <DataTable columns={["Name", "Email", "Role", "Status"]} rows={admins.map((admin) => ({ Name: admin.fullName, Email: admin.email, Role: admin.role, Status: admin.status }))} /> : <EmptyState title="No admins" message="Create an admin account to delegate operations." />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <h2 className="font-semibold">System logs</h2>
          </CardHeader>
          <CardContent>
            {logs.length ? <DataTable columns={["Action", "Entity", "Actor", "Date"]} rows={logs.map((log) => ({ Action: log.action, Entity: log.entityType, Actor: log.actor?.email ?? "-", Date: formatDateTime(log.createdAt) }))} /> : <EmptyState title="No logs" message="Audited actions will appear here." />}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

function Field({ name, label, type = "text" }: { name: string; label: string; type?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input name={name} type={type} />
    </div>
  );
}
