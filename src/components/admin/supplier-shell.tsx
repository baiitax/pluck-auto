"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Tags,
  UserRound,
  X,
} from "lucide-react";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { cn } from "@/lib/utils";

type SupplierNavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
};

const SUPPLIER_NAV: SupplierNavItem[] = [
  { href: "/admin/supplier", label: "Dashboard", icon: LayoutDashboard, section: "Portal" },
  { href: "/admin/supplier/products", label: "Products", icon: Package, section: "Catalogue" },
  { href: "/admin/supplier/prices", label: "Prices", icon: Tags, section: "Catalogue" },
  { href: "/admin/supplier/account", label: "Account", icon: UserRound, section: "Account" },
];

function breadcrumbFor(pathname: string): { label: string; href?: string }[] {
  const item = SUPPLIER_NAV.find((n) =>
    n.href === "/admin/supplier" ? pathname === n.href : pathname.startsWith(n.href),
  );
  const crumbs: { label: string; href?: string }[] = [
    { label: "Supplier portal", href: "/admin/supplier" },
  ];
  if (item && item.href !== "/admin/supplier") {
    crumbs.push({ label: item.label, href: item.href });
  }
  return crumbs;
}

function SidebarContent({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const sections = SUPPLIER_NAV.reduce<Record<string, SupplierNavItem[]>>((acc, item) => {
    (acc[item.section] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex items-center gap-3 border-b border-white/10 px-5 py-5",
          collapsed && "justify-center px-2",
        )}
      >
        <img
          src="/brand/pluck-mark.png"
          alt=""
          className="h-8 w-auto shrink-0 brightness-0 invert"
        />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate font-display text-[12.5px] font-extrabold tracking-tight text-white">
              PLUCK AUTOMOBILE
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
              Supplier portal
            </p>
          </div>
        )}
      </div>

      <nav aria-label="Supplier" className="flex-1 overflow-y-auto px-3 py-4">
        {Object.entries(sections).map(([section, items]) => (
          <div key={section} className="mb-5">
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/40">
                {section}
              </p>
            )}
            <ul className="space-y-1">
              {items.map((item) => {
                const active =
                  item.href === "/admin/supplier"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-semibold transition",
                        active
                          ? "bg-brand-700 text-white shadow-[inset_3px_0_0_0_var(--color-gold-400)]"
                          : "text-white/70 hover:bg-white/10 hover:text-white",
                        collapsed && "justify-center px-2",
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      <item.icon
                        className={cn(
                          "h-4.5 w-4.5 shrink-0",
                          active ? "text-gold-300" : "text-white/50",
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-white/10 px-5 py-4", collapsed && "px-2")}>
        {!collapsed && (
          <p className="text-[11px] leading-relaxed text-white/45">
            Everything here is scoped to your supplier record — catalogue rows,
            prices and activity stay on your account.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Supplier portal shell — sidebar layout mirroring the administration shell
 * (collapsible desktop rail, mobile drawer, top bar with breadcrumbs and
 * identity). Intentionally separate from the admin sidebar: a SUPPLIER login
 * must never be shown the administration modules.
 */
export function SupplierShell({
  identity,
  supplierName,
  children,
}: {
  identity: { fullName: string; email: string } | null;
  supplierName: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const crumbs = breadcrumbFor(pathname);
  const initials = supplierName
    ? supplierName
        .split(/\s+/)
        .map((p) => p[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?"
    : identity
      ? identity.email.slice(0, 2).toUpperCase()
      : "?";

  return (
    <div className="flex min-h-dvh bg-surface-warm">
      {/* Desktop sidebar */}
      <aside
        aria-label="Supplier sidebar"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-black/20 bg-brand-950 transition-[width] duration-200 lg:flex",
          collapsed ? "w-[72px]" : "w-[264px]",
        )}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="absolute inset-0 bg-ink-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[272px] bg-brand-950 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 rounded-md p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-50 flex h-16 items-center gap-3 border-b border-border-subtle bg-white/95 px-4 backdrop-blur md:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="rounded-md p-2 text-ink-600 transition hover:bg-ink-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-md p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-800 lg:block"
          >
            {collapsed ? <PanelLeftOpen className="h-4.5 w-4.5" /> : <PanelLeftClose className="h-4.5 w-4.5" />}
          </button>

          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 truncate text-[13px]">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-1.5 truncate">
                  {i > 0 && <span className="text-ink-300">/</span>}
                  {c.href && i < crumbs.length - 1 ? (
                    <Link href={c.href} className="truncate text-ink-500 hover:text-brand-700">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="truncate font-semibold text-ink-900">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          {/* Supplier identity */}
          <div className="flex items-center gap-3 border-l border-border-subtle pl-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-[13px] font-bold text-ink-900">
                {supplierName ?? "No supplier linked"}
              </p>
              <p className="max-w-[180px] truncate text-[11px] font-semibold text-ink-400">
                {identity?.email ?? "Database not configured"}
              </p>
            </div>
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-800 font-display text-xs font-extrabold text-gold-300"
            >
              {initials}
            </span>
            {identity && <SignOutButton />}
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
