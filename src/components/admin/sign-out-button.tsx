"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

/** Signs the staff member out of Supabase Auth and returns to /admin/login. */
export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    if (busy) return;
    setBusy(true);
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && anon) {
        const supabase = createBrowserClient(url, anon);
        await supabase.auth.signOut();
      }
    } catch {
      // Session may already be invalid — continue to the login screen.
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      aria-label="Sign out"
      className="rounded-md p-2 text-ink-500 transition hover:bg-ink-100 hover:text-red-600 disabled:opacity-50"
    >
      <LogOut className="h-4.5 w-4.5" />
    </button>
  );
}
