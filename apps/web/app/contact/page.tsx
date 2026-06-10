"use client";

import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { contactSchema } from "@/lib/schemas";

export default function ContactPage() {
  const form = useForm<z.infer<typeof contactSchema>>({ resolver: zodResolver(contactSchema) });
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="font-display text-5xl">Contact</h1>
          <p className="text-sm text-steel">Messages are shown locally for now; wire this to your email provider when ready.</p>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={form.handleSubmit(() => {
              toast.success("Message received");
              form.reset();
            })}
          >
            <div>
              <Label>Name</Label>
              <Input {...form.register("name")} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...form.register("email")} />
            </div>
            <div>
              <Label>Message</Label>
              <Textarea {...form.register("message")} />
            </div>
            <Button>Send message</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
