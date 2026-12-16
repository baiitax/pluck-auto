"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { updateProfile } from "@/app/(storefront)/account/profile/actions";

export type ProfileFormValues = {
  email: string;
  fullName: string;
  phone: string;
  companyName: string;
  rcNumber: string;
  businessAddress: string;
  verified: boolean;
};

/**
 * Buyer profile editor. When the company is verified the business fields
 * are locked (they back the verification the team granted) — contact
 * fields stay editable in every state.
 */
export function ProfileForm({ values }: { values: ProfileFormValues }) {
  const [fullName, setFullName] = useState(values.fullName);
  const [phone, setPhone] = useState(values.phone);
  const [companyName, setCompanyName] = useState(values.companyName);
  const [rcNumber, setRcNumber] = useState(values.rcNumber);
  const [businessAddress, setBusinessAddress] = useState(values.businessAddress);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    setError(null);
    setDone(false);
    const fd = new FormData();
    fd.set("full_name", fullName);
    fd.set("phone", phone);
    fd.set("company_name", companyName);
    fd.set("rc_number", rcNumber);
    fd.set("business_address", businessAddress);
    startTransition(async () => {
      const result = await updateProfile(fd);
      if (result.ok) setDone(true);
      else setError(result.error ?? "The profile could not be saved.");
    });
  }

  const field =
    "h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-[13px] text-ink-800 placeholder:text-ink-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-400/50 disabled:bg-ink-50 disabled:text-ink-500";
  const label = "mb-1.5 block text-[12.5px] font-semibold text-ink-700";

  return (
    <div className="space-y-4">
      <div>
        <label className={label} htmlFor="pf-email">
          Email (sign-in address)
        </label>
        <input
          id="pf-email"
          type="email"
          value={values.email}
          disabled
          readOnly
          className={field}
        />
        <p className="mt-1 text-[11.5px] text-ink-400">
          Managed by your login — contact support to change it.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="pf-name">
            Contact name
          </label>
          <input
            id="pf-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={120}
            placeholder="Your full name"
            disabled={pending}
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="pf-phone">
            Phone
          </label>
          <input
            id="pf-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
            placeholder="+234…"
            disabled={pending}
            className={field}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border-subtle bg-ink-50/60 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[12.5px] font-bold uppercase tracking-wider text-ink-500">
            Business details
          </p>
          {values.verified && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              locked while verified
            </span>
          )}
        </div>
        <div className="space-y-4">
          <div>
            <label className={label} htmlFor="pf-company">
              Company name
            </label>
            <input
              id="pf-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              maxLength={160}
              placeholder="Registered business name"
              disabled={pending || values.verified}
              className={field}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="pf-rc">
                RC number
              </label>
              <input
                id="pf-rc"
                type="text"
                value={rcNumber}
                onChange={(e) => setRcNumber(e.target.value)}
                maxLength={60}
                placeholder="Company registration no."
                disabled={pending || values.verified}
                className={field}
              />
            </div>
            <div>
              <label className={label} htmlFor="pf-address">
                Business address
              </label>
              <input
                id="pf-address"
                type="text"
                value={businessAddress}
                onChange={(e) => setBusinessAddress(e.target.value)}
                maxLength={240}
                placeholder="Street, city, state"
                disabled={pending || values.verified}
                className={field}
              />
            </div>
          </div>
          {values.verified && (
            <p className="text-[11.5px] leading-relaxed text-ink-500">
              Company details are locked because your verification is based on them — contact
              sales to make a change.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-800 px-5 text-[13px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save changes
        </button>
        {error && (
          <p role="alert" className="text-[12.5px] font-medium text-red-600">
            {error}
          </p>
        )}
        {done && !error && (
          <p className="text-[12.5px] font-medium text-emerald-700">Profile saved.</p>
        )}
      </div>
    </div>
  );
}
