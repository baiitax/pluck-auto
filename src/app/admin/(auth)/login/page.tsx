import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentStaff, isSupabaseAuthConfigured } from "@/lib/admin/auth";
import { DashboardSkeleton } from "@/components/admin/data-states";

export const metadata: Metadata = {
  title: "Staff sign in",
  description: "Pluck Automobile administration sign-in.",
};

export default async function AdminLoginPage() {
  const configured = isSupabaseAuthConfigured();

  // Already signed in → go straight to the dashboard. Non-staff sessions are
  // rejected by the panel layout with a 403, not by hiding the login form.
  if (configured) {
    const staff = await getCurrentStaff();
    if (staff.status === "authenticated") redirect("/admin");
  }

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <LoginForm configured={configured} />
    </Suspense>
  );
}
