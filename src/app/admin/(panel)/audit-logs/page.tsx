import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import {
  AccessDenied,
  DatabaseWarning,
  EmptyState,
  ErrorState,
} from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";
import { createAdminServerClient } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Audit logs" };

/** Bounded read — the audit table is append-only and never unbounded. */
const MAX_ROWS = 50;

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  actor_user_id: string | null;
  ip_address: string | null;
  created_at: string;
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export default async function AdminAuditLogsPage() {
  const access = await guardPage("audit.read");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Audit logs"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Intelligence" },
        { label: "Audit logs" },
      ]}
      description="Append-only record of administrative actions. Entries are written by trusted server processes; no staff member can edit or delete them (enforced by database policy and trigger)."
      actions={
        <StatusBadge tone="neutral">Latest {MAX_ROWS} entries</StatusBadge>
      }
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
      .from("audit_logs")
      .select("id, action, entity_type, entity_id, actor_user_id, ip_address, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS);

    if (error) {
      return (
        <>
          {header}
          <ErrorState message={error.message} onRetryHref="/admin/audit-logs" />
        </>
      );
    }

    const rows = (data ?? []) as AuditRow[];

    return (
      <>
        {header}
        <Panel
          title="Audit trail"
          description="Rows are only visible to staff holding audit.read; anonymous and non-staff sessions cannot read this table at all."
        >
          {rows.length === 0 ? (
            <EmptyState
              title="No audit events recorded yet"
              description="The audit infrastructure is established. The first entries appear when administrative write operations begin in subsequent phases — this empty state is truthful, not a loading failure."
              icon={<ScrollText className="h-5 w-5" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="pb-3 pr-4 font-bold">When</th>
                    <th className="pb-3 pr-4 font-bold">Action</th>
                    <th className="pb-3 pr-4 font-bold">Entity</th>
                    <th className="pb-3 pr-4 font-bold">Entity ID</th>
                    <th className="pb-3 pr-4 font-bold">Actor</th>
                    <th className="pb-3 font-bold">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-border-subtle last:border-0">
                      <td className="py-3 pr-4 whitespace-nowrap text-ink-600">
                        {formatWhen(row.created_at)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge tone="neutral">{row.action}</StatusBadge>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-ink-800">
                        {row.entity_type}
                      </td>
                      <td className="py-3 pr-4 font-mono text-[12px] text-ink-500">
                        {row.entity_id ? `${row.entity_id.slice(0, 12)}…` : "—"}
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11.5px] text-ink-500">
                        {row.actor_user_id ? `${row.actor_user_id.slice(0, 12)}…` : "system"}
                      </td>
                      <td className="py-3 text-[12px] text-ink-500">{row.ip_address ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  } catch (err) {
    return (
      <>
        {header}
        <ErrorState
          message={err instanceof Error ? err.message : "Query failed."}
          onRetryHref="/admin/audit-logs"
        />
      </>
    );
  }
}
