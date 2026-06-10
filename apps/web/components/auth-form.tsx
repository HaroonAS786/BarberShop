"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/auth-client";
import { loginSchema, registerSchema } from "@/lib/schemas";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader } from "./ui/card";
import { Input, Label } from "./ui/input";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const schema = mode === "login" ? loginSchema : registerSchema;
  const form = useForm<any>({ resolver: zodResolver(schema) });

  async function onSubmit(values: any) {
    try {
      const session = mode === "login" ? await api.login(values) : await api.register(values);
      saveSession(session);
      toast.success(mode === "login" ? "Welcome back" : "Account created");
      const role = session.user.role;
      router.push(role === "BARBER" ? "/dashboard/barber" : role === "ADMIN" ? "/dashboard/admin" : role === "SUPER_ADMIN" ? "/dashboard/super-admin" : "/dashboard/customer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <h1 className="font-display text-4xl">{mode === "login" ? "Login" : "Create account"}</h1>
        <p className="text-sm text-steel">{mode === "login" ? "Access bookings, payments, and dashboards." : "Book faster and manage your visits."}</p>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)}>
          {mode === "register" ? (
            <>
              <div>
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" {...form.register("fullName" as never)} />
                <FieldError message={form.formState.errors.fullName?.message as string} />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...form.register("phone" as never)} />
                <FieldError message={form.formState.errors.phone?.message as string} />
              </div>
            </>
          ) : null}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...form.register("email" as never)} />
            <FieldError message={form.formState.errors.email?.message as string} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" {...form.register("password" as never)} />
            <FieldError message={form.formState.errors.password?.message as string} />
          </div>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {mode === "login" ? "Login" : "Register"}
          </Button>
        </form>
        <div className="mt-5 flex justify-between text-sm text-steel">
          {mode === "login" ? (
            <>
              <Link href="/register" className="font-semibold text-brass">
                Create account
              </Link>
              <Link href="/forgot-password">Forgot password?</Link>
            </>
          ) : (
            <Link href="/login" className="font-semibold text-brass">
              Already have an account?
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-sm text-ember">{message}</p> : null;
}
