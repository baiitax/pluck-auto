import type { Metadata } from "next";
import { UsersRound } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { BuyerDecisionForm } from "@/components/admin/buyer-decision-form";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Buyers" };

/** Bounded read — the buyer roster is paged by status in later phases. */
const MAX_ROWS = 200;

type BuyerRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  rc_number: string | null;
  business_address: string | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  verification_note: string | null;
  verification_submitted_at: string | null;
  verified_at: string | null;
  created_at: string;
};

const statusTone: Record<BuyerRow["verification_status"], "gold" | "green" | "red" | "neutral"> = {
  pending: "gold",
  verified: "green",
  rejected: "red",
  unverified: "neutral",
};

const statusOrder: Record<BuyerRow["verification_status"], number> = {
  pending: 0,
  unverified: 1,
  rejected: 2,
  verified: 3,
};

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * B2B buyer verification queue (Phase 02B, SEC-02A-003 companion).
 *
 * Reads run under the staff session and are constrained by
 * customer_profiles_admin_read (buyers.read). Decisions are server actions
 * gated by buyers.verify; the database independently refuses status
 * transitions without that permission (RLS policy + guard trigger).
 */
export default async function AdminBuyersPage() {
  const access = await guardPage("buyers.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Buyers"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Commerce" },
        { label: "Buyers" },
      ]}
      description="B2B buyer verification queue. Approving a company unlocks commercial ordering for its signed-in users — the database refuses buyer orders without a verified profile, and only buyers.verify holders can approve or reject."
      actions={<StatusBadge tone="neutral">{access.kind === "ready" ? access.staff.fullName : ""}</StatusBadge>}
    />
  );

  if (access.kind === "unconfigured") {
    return (
      <>
        {header}
        <DatabaseWarning />
      </>
    );
  }

  const supabase = await createAdminServerClient();
  if (!supabase) {
    return (
      <>
        {header}
        <DatabaseWarning />
      </>
    );
  }

  try {
    const { data, error } = await supabase
      .from("customer_profiles")
      .select(
        "id, full_name, email, phone, company_name, rc_number, business_address, verification_status, verification_note, verification_submitted_at, verified_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS);

    if (error) {
      return (
        <>
          {header}
          <ErrorState message={error.message} onRetryHref="/admin/buyers" />
        </>
      );
    }

    const rows = ((data ?? []) as BuyerRow[]).sort((a, b) => {
      const rank = statusOrder[a.verification_status] - statusOrder[b.verification_status];
      if (rank !== 0) return rank;
      return (b.verification_submitted_at ?? b.created_at).localeCompare(
        a.verification_submitted_at ?? a.created_at,
      );
    });

    const pendingCount = rows.filter((r) => r.verification_status === "pending").length;
    const verifiedCount = rows.filter((r) => r.verification_status === "verified").length;

    return (
      <>
        {header}
        <Panel
          title="Verification queue"
          description={`${pendingCount} awaiting decision · ${verifiedCount} verified · only rows still pending show decision controls.`}
        >
          {rows.length === 0 ? (
            <EmptyState
              title="No buyer profiles yet"
              description="Business registrations appear here the moment a buyer signs up from the storefront (Log in / Sign up in the navbar)."
              icon={<UsersRound className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">Company</th>
                    <th className="pb-3 pr-4 font-bold">Contact</th>
                    <th className="pb-3 pr-4 font-bold">RC / Address</th>
                    <th className="pb-3 pr-4 font-bold">Submitted</th>
                    <th className="pb-3 pr-4 font-bold">Status</th>
                    <th className="pb-3 font-bold">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-border-subtle last:border-0 align-top">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-ink-900">{row.company_name ?? "—"}</p>
                        {row.verification_note && row.verification_status !== "pending" && (
                          <p className="mt-0.5 max-w-[220px] text-[11.5px] text-ink-500">
                            note: {row.verification_note}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-ink-800">{row.full_name ?? "—"}</p>
                        <p className="text-[12px] text-ink-500">{row.email ?? "—"}</p>
                        <p className="text-[12px] text-ink-500">{row.phone ?? ""}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-[12.5px] text-ink-600">
                        <p className="font-mono">{row.rc_number ?? "—"}</p>
                        <p className="mt-0.5 max-w-[200px] text-ink-500">
                          {row.business_address ?? "—"}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap text-ink-600">
                        {formatWhen(row.verification_submitted_at)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge tone={statusTone[row.verification_status]}>
                          {row.verification_status}
                        </StatusBadge>
                        {row.verified_at && (
                          <p className="mt-1 text-[11.5px] text-ink-400">
                            {formatWhen(row.verified_at)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5">
                        {row.verification_status === "pending" ? (
                          <BuyerDecisionForm profileId={row.id} />
                        ) : (
                          <span className="text-[12px] text-ink-400">No action needed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  } catch {
    return (
      <>
        {header}
        <ErrorState message="Could not load the buyer roster." onRetryHref="/admin/buyers" />
      </>
    );
  }
}
