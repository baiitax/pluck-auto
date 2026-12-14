"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-fields";
import { useToast } from "@/hooks/use-toast";
import {
  compatibilityRequestSchema,
  type CompatibilityRequestForm,
} from "@/lib/validation/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Upload } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

const MAKES = [
  "CHERY", "JAC", "JMC", "HONGQI", "GEELY", "MG", "CHANGAN", "BYD", "BAIC", "GWM", "SAIC", "FOTON",
  "Other",
];

/** Part verification / compatibility request form (saved via /api/requests). */
export function CompatibilityForm() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const presetPart = searchParams.get("part") ?? "";
  const presetProduct = searchParams.get("product") ?? "";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompatibilityRequestForm>({
    resolver: zodResolver(compatibilityRequestSchema),
    defaultValues: {
      make: "",
      model: "",
      partRequired: presetProduct || presetPart,
      existingPartNumber: presetPart,
    },
  });

  const onSubmit = async (values: CompatibilityRequestForm) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "compatibility", payload: values }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error ?? "Could not submit the request. Please try again.");
        return;
      }
      setDone(data.message ?? "Request received.");
      reset();
      toast.success("Verification request submitted");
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
        <h3 className="mt-3 font-display text-lg font-extrabold text-brand-900">
          Request submitted
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-brand-800">{done}</p>
        <Button variant="outline" className="mt-4" onClick={() => setDone(null)}>
          Submit another request
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field id="cr-make" label="Vehicle make" required error={errors.make?.message}>
        <Select id="cr-make" defaultValue="" invalid={!!errors.make} {...register("make")}>
          <option value="" disabled>Select make</option>
          {MAKES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
      </Field>

      <Field id="cr-model" label="Vehicle model" required error={errors.model?.message}>
        <Input id="cr-model" placeholder="e.g. Tiggo / S5 / Vigus" invalid={!!errors.model} {...register("model")} />
      </Field>

      <Field id="cr-year" label="Model year" required={false} error={errors.year?.message}>
        <Input id="cr-year" inputMode="numeric" placeholder="e.g. 2019" invalid={!!errors.year} {...register("year")} />
      </Field>

      <Field id="cr-engine" label="Engine specification" required={false} error={errors.engine?.message} hint="e.g. 1.5T or E4T15B">
        <Input id="cr-engine" placeholder="Engine type or code" invalid={!!errors.engine} {...register("engine")} />
      </Field>

      <Field
        id="cr-part"
        label="Part required"
        required
        error={errors.partRequired?.message}
        className="sm:col-span-2"
      >
        <Input
          id="cr-part"
          placeholder="e.g. Timing kit, cylinder head, sensor…"
          invalid={!!errors.partRequired}
          {...register("partRequired")}
        />
      </Field>

      <Field
        id="cr-partno"
        label="Existing part number"
        required={false}
        error={errors.existingPartNumber?.message}
        hint="If you have the number off the old part, include it"
      >
        <Input id="cr-partno" placeholder="e.g. E4G16-1003010" className="font-mono" invalid={!!errors.existingPartNumber} {...register("existingPartNumber")} />
      </Field>

      <Field id="cr-name" label="Your name" required error={errors.contactName?.message}>
        <Input id="cr-name" autoComplete="name" invalid={!!errors.contactName} {...register("contactName")} />
      </Field>

      <Field id="cr-phone" label="Phone number" required error={errors.phone?.message}>
        <Input id="cr-phone" type="tel" autoComplete="tel" placeholder="0801 234 5678" invalid={!!errors.phone} {...register("phone")} />
      </Field>

      <Field id="cr-email" label="Email" required={false} error={errors.email?.message}>
        <Input id="cr-email" type="email" autoComplete="email" invalid={!!errors.email} {...register("email")} />
      </Field>

      <Field id="cr-notes" label="Notes" required={false} error={errors.notes?.message} className="sm:col-span-2">
        <Textarea id="cr-notes" rows={3} placeholder="Anything else about the part or your vehicle…" {...register("notes")} />
      </Field>

      <div className="sm:col-span-2">
        <p className="mb-2 flex items-center gap-1.5 text-[12.5px] text-ink-500">
          <Upload className="h-3.5 w-3.5" /> Optional photograph — attach it on WhatsApp or email
          after submitting (photo upload arrives with storage integration).
        </p>
        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? "Submitting…" : "Submit verification request"}
        </Button>
      </div>
    </form>
  );
}
