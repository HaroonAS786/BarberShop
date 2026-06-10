"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password }) });
      toast.success("Password reset complete");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to reset password");
    }
  }
  return (
    <main className="px-4 py-16">
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <h1 className="font-display text-4xl">Reset password</h1>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={submit}>
            <div>
              <Label htmlFor="token">Token</Label>
              <Input id="token" value={token} onChange={(event) => setToken(event.target.value)} required />
            </div>
            <div>
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            <Button>Reset password</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
