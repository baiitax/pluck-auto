import type { Metadata } from "next";
import { Settings as SettingsIcon } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Panel, StatusBadge } from "@/components/admin/panels";
import { AccessDenied, DatabaseWarning } from "@/components/admin/data-states";
import { guardPage } from "@/lib/admin/page-access";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Settings" };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border-subtle py-2.5 last:border-0">
      <span className="text-[13px] text-ink-500">{label}</span>
      <span className="max-w-[60%] break-words text-right text-[13px] font-semibold text-ink-900">
        {value}
      </span>
    </div>
  );
}

function hostOf(url: string | undefined): string {
  if (!url) return "—";
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

const MODULES: { name: string; state: "live" | "read-only" | "future"; note: string }[] = [
  { name: "Dashboard", state: "live", note: "Live metrics from database rows" },
  { name: "Products", state: "read-only", note: "Catalogue overview (editing lands with products.write)" },
  { name: "Orders", state: "live", note: "Queue, detail & status transitions" },
  { name: "Inventory", state: "live", note: "Balances & adjustments" },
  { name: "Buyers", state: "live", note: "Verification queue with decisions" },
  { name: "Suppliers", state: "live", note: "Records & SKU mapping review" },
  { name: "Pricing", state: "live", note: "Selling prices & cost ledger" },
  { name: "Reports", state: "live", note: "Read-only aggregates" },
  { name: "Audit logs", state: "live", note: "Append-only activity trail" },
  { name: "Staff", state: "read-only", note: "Roster (role assignment lands with staff.manage)" },
  { name: "Settings", state: "live", note: "Configuration overview (this page)" },
  { name: "Quotes & requests", state: "future", note: "Compatibility requests are stored; a review queue is not built yet" },
];

/**
 * Settings (admin portal build-out, Batch 2) — honest configuration
 * overview. Everything shown here is either a public NEXT_PUBLIC value or
 * a presence flag; no secrets are read or displayed. Writes (feature
 * toggles, danger zone) are explicitly marked as not built rather than
 * faked.
 */
export default async function AdminSettingsPage() {
  const access = await guardPage("admin.settings");
  if (access.kind === "denied") {
    return <AccessDenied detail={access.detail} permission={access.permission} />;
  }

  const header = (
    <PageHeader
      title="Settings"
      breadcrumbs={[
        { label: "Admin", href: "/admin" },
        { label: "Administration" },
        { label: "Settings" },
      ]}
      description="Platform configuration overview: site identity, contact channels, connection status and module states. Only public configuration values are shown — no secrets are ever read here."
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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonSet = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const paystackServerSet = Boolean(
    process.env.PAYSTACK_SECRET_KEY || process.env.PAYSTACK_PUBLIC_KEY,
  );

  return (
    <>
      {header}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Site identity" description="Storefront branding and contact channels.">
          <Row label="Site name" value={siteConfig.name} />
          <Row label="Tagline" value={siteConfig.tagline} />
          <Row label="Site URL" value={siteConfig.url} />
          <Row label="Currency / locale" value={`${siteConfig.currency} · ${siteConfig.locale}`} />
          <Row label="Support email" value={siteConfig.supportEmail} />
          <Row
            label="WhatsApp"
            value={
              siteConfig.whatsapp ? (
                siteConfig.whatsapp
              ) : (
                <StatusBadge tone="neutral">not configured</StatusBadge>
              )
            }
          />
          <Row
            label="Instagram"
            value={
              siteConfig.social.instagram ? (
                siteConfig.social.instagram
              ) : (
                <StatusBadge tone="neutral">not set</StatusBadge>
              )
            }
          />
        </Panel>

        <Panel
          title="Connection"
          description="Public client configuration — presence flags only for key material."
        >
          <Row
            label="Supabase project"
            value={<span className="font-mono text-[12.5px]">{hostOf(supabaseUrl)}</span>}
          />
          <Row
            label="Anon key"
            value={
              supabaseAnonSet ? (
                <StatusBadge tone="green">configured</StatusBadge>
              ) : (
                <StatusBadge tone="red">missing</StatusBadge>
              )
            }
          />
          <Row
            label="Auth sessions"
            value={<span className="text-ink-600">Supabase Auth · httpOnly cookies</span>}
          />
          <Row
            label="Service-role key"
            value={<span className="text-ink-600">never used by this app</span>}
          />
          <p className="mt-3 text-[12px] leading-relaxed text-ink-400">
            Auth settings (auto-confirm, SMTP, JWT lifetime) are managed in the Supabase
            dashboard — this app has no server-side key to read them.
          </p>
        </Panel>

        <Panel title="Feature flags" description="Honest state of payment & channel flags.">
          <Row
            label="Paystack payments"
            value={
              paystackServerSet ? (
                <StatusBadge tone="green">server keys present</StatusBadge>
              ) : (
                <StatusBadge tone="gold">off — no server keys configured</StatusBadge>
              )
            }
          />
          <Row
            label="WhatsApp ordering"
            value={
              siteConfig.whatsapp ? (
                <StatusBadge tone="green">configured</StatusBadge>
              ) : (
                <StatusBadge tone="neutral">off — number not set</StatusBadge>
              )
            }
          />
          <Row label="B2B buyer verification" value={<StatusBadge tone="green">live</StatusBadge>} />
          <Row label="Order status workflow" value={<StatusBadge tone="green">live</StatusBadge>} />
          <p className="mt-3 text-[12px] leading-relaxed text-ink-400">
            Flag toggles are read-only here: no settings write path exists yet, and this page
            never shows a switch that would silently do nothing.
          </p>
        </Panel>

        <Panel title="Module status" description="What the administration portal can do today.">
          {MODULES.map((m) => (
            <div
              key={m.name}
              className="flex items-start justify-between gap-4 border-b border-border-subtle py-2.5 last:border-0"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink-900">{m.name}</p>
                <p className="text-[12px] text-ink-500">{m.note}</p>
              </div>
              <StatusBadge
                tone={m.state === "live" ? "green" : m.state === "read-only" ? "gold" : "neutral"}
              >
                {m.state}
              </StatusBadge>
            </div>
          ))}
        </Panel>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[12px] text-ink-400">
        <SettingsIcon className="h-3.5 w-3.5" />
        Configuration changes and danger-zone operations (feature toggles, retention,
        re-authentication) arrive with the settings write module — until then this page is a
        read-only source of truth.
      </p>
    </>
  );
}
