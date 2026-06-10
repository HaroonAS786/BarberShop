"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const response = await apiFetch<{ resetToken?: string }>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
      setToken(response.resetToken ?? "");
      toast.success("Reset instructions sent");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send reset");
    }
  }
  return (
    <main className="px-4 py-16">
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <h1 className="font-display text-4xl">Forgot password</h1>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={submit}>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>
            <Button>Send reset link</Button>
          </form>
          {token ? <p className="mt-4 rounded-md bg-paper p-3 text-sm text-steel">Local dev reset token: {token}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}
