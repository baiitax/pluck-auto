"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Car, Loader2, Plus } from "lucide-react";
import { addVehicle } from "@/app/(storefront)/account/vehicles/actions";

export type MakeOption = { id: string; name: string; models: string[] };

/** Add-to-garage form: make → dependent model select, optional year/engine. */
export function VehicleForm({ makes }: { makes: MakeOption[] }) {
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [engine, setEngine] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const models = useMemo(
    () => makes.find((m) => m.id === make)?.models ?? [],
    [makes, make],
  );

  // Auto-clear the success note so it never lingers after a later removal.
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 5000);
    return () => clearTimeout(t);
  }, [done]);

  function submit() {
    if (pending || !make || !model) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("make", makes.find((m) => m.id === make)?.name ?? make);
    fd.set("model", model);
    fd.set("year", year);
    fd.set("engine", engine);
    startTransition(async () => {
      const result = await addVehicle(fd);
      if (result.ok) {
        setDone(true);
        setModel("");
        setYear("");
        setEngine("");
      } else {
        setError(result.error ?? "The vehicle could not be saved.");
      }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select
          value={make}
          onChange={(e) => {
            setMake(e.target.value);
            setModel("");
          }}
          disabled={pending}
          aria-label="Make"
          className="h-10 w-44 rounded-lg border border-ink-200 bg-white px-2.5 text-[13px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="">Make…</option>
          {makes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          disabled={pending || !make}
          aria-label="Model"
          className="h-10 w-48 rounded-lg border border-ink-200 bg-white px-2.5 text-[13px] font-medium text-ink-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        >
          <option value="">{make ? "Model…" : "Pick a make first"}</option>
          {models.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <input
          type="text"
          inputMode="numeric"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          placeholder="Year"
          maxLength={4}
          aria-label="Year"
          disabled={pending}
          className="h-10 w-24 rounded-lg border border-ink-200 bg-white px-2.5 text-[13px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        />
        <input
          type="text"
          value={engine}
          onChange={(e) => setEngine(e.target.value)}
          placeholder="Engine (e.g. 1.5T)"
          maxLength={60}
          aria-label="Engine"
          disabled={pending}
          className="h-10 w-48 rounded-lg border border-ink-200 bg-white px-2.5 text-[13px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50"
        />
        <button
          type="button"
          onClick={submit}
          disabled={pending || !make || !model}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-4 text-[13px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add vehicle
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-2 flex items-center gap-1 text-[12.5px] font-medium text-emerald-700">
          <Car className="h-3.5 w-3.5" /> Vehicle added to your garage.
        </p>
      )}
    </div>
  );
}
