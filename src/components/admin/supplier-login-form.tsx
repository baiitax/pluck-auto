"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2, UserPlus } from "lucide-react";
import { createSupplierLogin } from "@/app/admin/(panel)/staff/actions";

export type SupplierOption = { id: string; name: string };

/**
 * Provision a supplier portal login (staff.manage only — the server action
 * re-checks the permission; this form is never the authority).
 */
export function SupplierLoginForm({ suppliers }: { suppliers: SupplierOption[] }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("full_name", fullName);
    fd.set("email", email);
    fd.set("phone", phone);
    fd.set("password", password);
    fd.set("supplier_id", supplierId);
    startTransition(async () => {
      const result = await createSupplierLogin(fd);
      if (result.ok) {
        setDone(true);
        setFullName("");
        setEmail("");
        setPhone("");
        setPassword("");
        setSupplierId("");
      } else {
        setError(result.error ?? "Could not create the login.");
      }
    });
  }

  const field =
    "h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-[13px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50";
  const label = "mb-1.5 block text-[12px] font-semibold text-ink-600";

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className={label} htmlFor="sl-name">
            Contact name
          </label>
          <input
            id="sl-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={120}
            placeholder="Full name"
            disabled={pending}
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="sl-email">
            Email (login)
          </label>
          <input
            id="sl-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={200}
            placeholder="rep@supplier.com"
            disabled={pending}
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="sl-phone">
            Phone (optional)
          </label>
          <input
            id="sl-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
            placeholder="+234…"
            disabled={pending}
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="sl-supplier">
            Linked supplier
          </label>
          <select
            id="sl-supplier"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            disabled={pending || suppliers.length === 0}
            className={field}
          >
            <option value="">
              {suppliers.length === 0 ? "No suppliers yet" : "Choose supplier…"}
            </option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="sl-password">
            Initial password
          </label>
          <input
            id="sl-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={128}
            placeholder="Min. 8 characters"
            disabled={pending}
            className={field}
          />
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={submit}
            disabled={pending || !fullName || !email || !password || !supplierId}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-brand-800 px-5 text-[13px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Create supplier login
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-[12.5px] font-medium text-red-600">
          {error}
        </p>
      )}
      {done && !error && (
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700">
          <KeyRound className="h-3.5 w-3.5" /> Login created — the supplier can now sign in at
          /admin/login. Share the initial password out of band.
        </p>
      )}
    </div>
  );
}
