"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-fields";
import { useToast } from "@/hooks/use-toast";
import { contactSchema, type ContactForm as ContactFormValues } from "@/lib/validation/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

export function ContactForm() {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "contact", payload: values }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error ?? "Could not send your message.");
        return;
      }
      setDone(true);
      reset();
      toast.success("Message sent");
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-brand-700" />
        <h3 className="mt-3 font-display text-lg font-extrabold text-brand-900">Message sent</h3>
        <p className="mt-2 text-sm text-brand-800">Our team will get back to you shortly.</p>
        <Button variant="outline" className="mt-4" onClick={() => setDone(false)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field id="ct-name" label="Your name" required error={errors.name?.message}>
        <Input id="ct-name" autoComplete="name" invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field id="ct-phone" label="Phone number" required error={errors.phone?.message}>
        <Input id="ct-phone" type="tel" autoComplete="tel" invalid={!!errors.phone} {...register("phone")} />
      </Field>
      <Field id="ct-email" label="Email" required={false} error={errors.email?.message}>
        <Input id="ct-email" type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field id="ct-subject" label="Subject" required error={errors.subject?.message}>
        <Input id="ct-subject" placeholder="e.g. Order status enquiry" invalid={!!errors.subject} {...register("subject")} />
      </Field>
      <Field id="ct-message" label="Message" required error={errors.message?.message} className="sm:col-span-2">
        <Textarea id="ct-message" rows={5} invalid={!!errors.message} {...register("message")} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
