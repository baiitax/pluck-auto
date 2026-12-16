"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-fields";
import { useToast } from "@/hooks/use-toast";
import {
  compatibilityRequestSchema,
  type CompatibilityRequestForm,
} from "@/lib/validation/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, ClipboardCheck, Upload, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

const MAKES = [
  "CHERY", "JAC", "JMC", "HONGQI", "GEELY", "MG", "CHANGAN", "BYD", "BAIC", "GWM", "SAIC", "FOTON",
  "Other",
];

function GroupLegend({ children }: { children: React.ReactNode }) {
  return (
    <p className="sm:col-span-2 -mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">
      <span className="h-px w-4 bg-ink-300" aria-hidden />
      {children}
    </p>
  );
}

/** Part verification / compatibility request form (saved via /api/requests). */
export function CompatibilityForm() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const presetPart = searchParams.get("part") ?? "";
  const presetProduct = searchParams.get("product") ?? "";
  const [showPreset, setShowPreset] = useState(Boolean(presetPart || presetProduct));

  const {
    register,
    handleSubmit,
    reset,
    getValues,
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

  const clearPreset = () => {
    reset({
      ...getValues(),
      partRequired: "",
      existingPartNumber: "",
    });
    setShowPreset(false);
  };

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
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-7 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-700 text-white">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h3 className="mt-4 font-display text-lg font-extrabold text-brand-900">
          Request submitted
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-brand-800">{done}</p>
        <div className="mx-auto mt-4 flex max-w-md items-start gap-2.5 rounded-xl border border-brand-200 bg-white/70 p-3.5 text-left text-[12.5px] leading-relaxed text-brand-900">
          <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <span>
            A team member reviews every request manually against the supplier register —
            typically responding with fitment status, price and availability before you commit.
          </span>
        </div>
        <Button variant="outline" className="mt-4" onClick={() => setDone(null)}>
          Submit another request
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      {showPreset && (presetPart || presetProduct) && (
        <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-gold-200 bg-gold-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-gold-800">
          <span className="truncate">
            Pre-filled from product:{" "}
            <span className="font-bold">{presetProduct || presetPart}</span>
            {presetPart && presetProduct && (
              <span className="font-mono text-gold-700"> · {presetPart}</span>
            )}
          </span>
          <button
            type="button"
            onClick={clearPreset}
            aria-label="Clear pre-filled part details"
            className="ml-auto shrink-0 rounded-full p-1 text-gold-600 transition hover:bg-gold-100 hover:text-gold-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <GroupLegend>Your vehicle</GroupLegend>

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

      <GroupLegend>The part you need</GroupLegend>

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

      <Field id="cr-notes" label="Notes" required={false} error={errors.notes?.message}>
        <Textarea id="cr-notes" rows={3} placeholder="Anything else about the part or your vehicle…" {...register("notes")} />
      </Field>

      <GroupLegend>Your details</GroupLegend>

      <Field id="cr-name" label="Your name" required error={errors.contactName?.message}>
        <Input id="cr-name" autoComplete="name" invalid={!!errors.contactName} {...register("contactName")} />
      </Field>

      <Field id="cr-phone" label="Phone number" required error={errors.phone?.message}>
        <Input id="cr-phone" type="tel" autoComplete="tel" placeholder="0801 234 5678" invalid={!!errors.phone} {...register("phone")} />
      </Field>

      <Field id="cr-email" label="Email" required={false} error={errors.email?.message} className="sm:col-span-2">
        <Input id="cr-email" type="email" autoComplete="email" placeholder="Optional — for written confirmation" invalid={!!errors.email} {...register("email")} />
      </Field>

      <div className="sm:col-span-2 border-t border-border-subtle pt-4">
        <p className="mb-3 flex items-center gap-1.5 text-[12.5px] text-ink-500">
          <Upload className="h-3.5 w-3.5 shrink-0" /> Optional photograph — attach it on WhatsApp or email
          after submitting (photo upload arrives with storage integration).
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
            {submitting ? "Submitting…" : "Submit verification request"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </Button>
          <p className="text-[12px] leading-relaxed text-ink-400 sm:max-w-xs">
            No payment, no obligation — we confirm fitment before anything is quoted.
          </p>
        </div>
      </div>
    </form>
  );
}
