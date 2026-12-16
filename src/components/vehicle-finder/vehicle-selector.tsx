"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-fields";
import { getModelsForMake, getVariantsForModel, vehicleMakes } from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Car, CheckCircle2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

/**
 * Interactive vehicle discovery: make → model → year → engine.
 * Only models and engine combinations present in the catalogue are offered;
 * year is a free input because year-level fitment data is not yet verified.
 */
export function VehicleSelector({
  compact = false,
  onDone,
}: {
  compact?: boolean;
  onDone?: (v: { make: string; model: string; year?: string; engine?: string }) => void;
}) {
  const router = useRouter();
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [engine, setEngine] = useState("");
  const [error, setError] = useState("");

  const models = useMemo(() => (make ? getModelsForMake(make) : []), [make]);
  const variants = useMemo(() => (model ? getVariantsForModel(model) : []), [model]);
  const engines = useMemo(() => {
    const set = new Set<string>();
    variants.forEach((v) => {
      if (v.engine) set.add(v.engine);
      if (v.engineCode) set.add(v.engineCode);
    });
    return [...set];
  }, [variants]);

  const step = !make ? 0 : !model ? 1 : 2;

  const resetModel = () => {
    setModel("");
    setEngine("");
    setYear("");
    setError("");
  };

  const submit = () => {
    if (!make || !model) {
      setError("Select a manufacturer and model to continue.");
      return;
    }
    if (year && !/^(19[89][0-9]|20[0-4][0-9])$/.test(year)) {
      setError("Enter a valid 4-digit year, or leave it blank.");
      return;
    }
    setError("");
    const payload = { make, model, year: year || undefined, engine: engine || undefined };
    if (onDone) onDone(payload);
    else {
      const qs = new URLSearchParams({ make, model });
      if (year) qs.set("year", year);
      if (engine) qs.set("engine", engine);
      router.push(`/vehicles?${qs.toString()}`);
    }
  };

  const steps = ["Manufacturer", "Model", "Details"];

  return (
    <div
      className={cn(
        "rounded-2xl border border-border-subtle bg-white p-5 shadow-card md:p-6",
        compact && "shadow-none",
      )}
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-800 text-gold-300">
          <Car className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-display text-base font-extrabold text-ink-950">
            Find Parts for My Vehicle
          </h3>
          <p className="text-xs text-ink-500">
            Only catalogue-supported combinations are shown.
          </p>
        </div>
      </div>

      {/* Step indicator */}
      <ol className="mb-5 flex items-center gap-2" aria-label="Selection progress">
        {steps.map((label, i) => {
          const done = i < step;
          const inner = (
            <>
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition",
                  done
                    ? "bg-brand-700 text-white"
                    : i === step
                      ? "bg-gold-500 text-ink-950"
                      : "bg-ink-100 text-ink-400",
                )}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-[11.5px] font-semibold sm:block",
                  i === step ? "text-ink-900" : done ? "text-ink-500" : "text-ink-400",
                )}
              >
                {label}
              </span>
            </>
          );
          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              {done ? (
                <button
                  type="button"
                  onClick={() => {
                    if (i === 0) {
                      setMake("");
                      resetModel();
                    } else if (i === 1) {
                      resetModel();
                    }
                  }}
                  className="flex flex-1 items-center gap-2 text-left hover:opacity-80"
                  aria-label={`Back to ${label}`}
                >
                  {inner}
                </button>
              ) : (
                <span className="flex flex-1 items-center gap-2">{inner}</span>
              )}
              {i < steps.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1 transition-colors",
                    i < step ? "bg-brand-500" : "bg-ink-200",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>

      <motion.div key={step} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}>
        {step === 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {vehicleMakes.map((m) => {
              const modelCount = getModelsForMake(m.slug).length;
              return (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => {
                    setMake(m.slug);
                    resetModel();
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-3.5 text-center text-[13px] font-bold transition",
                    make === m.slug
                      ? "border-brand-700 bg-brand-50 text-brand-800 ring-2 ring-brand-200"
                      : "border-ink-200 bg-white text-ink-700 hover:border-brand-400 hover:bg-brand-50/50",
                  )}
                >
                  {m.name}
                  {m.priority ? (
                    <span className="mt-0.5 block text-[9.5px] font-semibold uppercase tracking-wide text-gold-600">
                      Catalogue live
                    </span>
                  ) : (
                    <span className="mt-0.5 block text-[9.5px] font-medium text-ink-400">
                      {modelCount > 0 ? `${modelCount} model${modelCount > 1 ? "s" : ""}` : "Coverage pending"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {step === 1 && (
          <div>
            <button
              type="button"
              onClick={resetModel}
              className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-ink-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change manufacturer
            </button>
            {models.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {models.map((m) => (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => {
                      setModel(m.slug);
                      setEngine("");
                    }}
                    className={cn(
                      "rounded-xl border px-3 py-3.5 text-center text-[13px] font-bold transition",
                      model === m.slug
                        ? "border-brand-700 bg-brand-50 text-brand-800 ring-2 ring-brand-200"
                        : "border-ink-200 bg-white text-ink-700 hover:border-brand-400",
                    )}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-ink-50 p-4 text-sm text-ink-500">
                No catalogue models recorded for this manufacturer yet — submit a part request and
                we&apos;ll confirm.
              </p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-[12.5px] font-bold text-brand-800">
                {vehicleMakes.find((m) => m.slug === make)?.name ?? make}
              </span>
              <span className="text-ink-300">→</span>
              <span className="rounded-full border border-ink-200 bg-ink-50 px-3 py-1.5 text-[12.5px] font-bold text-ink-800">
                {models.find((m) => m.slug === model)?.name ?? model}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <button
                type="button"
                onClick={() => setModel("")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-ink-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Change model
              </button>
              <button
                type="button"
                onClick={() => {
                  setMake("");
                  resetModel();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-ink-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Change manufacturer
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="vs-year" label="Model year" hint="Leave blank if unsure — we'll verify fitment" required={false}>
                <Input
                  id="vs-year"
                  inputMode="numeric"
                  placeholder="e.g. 2019"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  maxLength={4}
                />
              </Field>

              <Field
                id="vs-engine"
                label="Engine type / code"
                hint={engines.length ? "From catalogue records" : "Not in catalogue — describe it below"}
                required={false}
              >
                {engines.length ? (
                  <Select id="vs-engine" value={engine} onChange={(e) => setEngine(e.target.value)}>
                    <option value="">Select engine (optional)</option>
                    {engines.map((eng) => (
                      <option key={eng} value={eng}>
                        {eng}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    id="vs-engine"
                    placeholder="e.g. 1.5T or engine code"
                    value={engine}
                    onChange={(e) => setEngine(e.target.value)}
                  />
                )}
              </Field>
            </div>

            <div aria-live="polite">
              {error && (
                <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}
            </div>

            <Button onClick={submit} size="lg" className="w-full">
              <Search className="h-4 w-4" /> Show Matching Parts
              <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="text-[11.5px] leading-relaxed text-ink-400">
              Results are labelled with their fitment verification status. Approximate matches are
              never presented as confirmed compatibility.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
