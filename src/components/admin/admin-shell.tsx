"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ADMIN_NAV, SidebarContent, MobileSidebarClose } from "@/components/admin/sidebar-nav";
import { SignOutButton } from "@/components/admin/sign-out-button";

export type ShellIdentity = {
  fullName: string;
  email: string;
  roles: string[];
} | null;

type Props = {
  identity: ShellIdentity;
  children: React.ReactNode;
};

function breadcrumbFor(pathname: string): { label: string; href?: string }[] {
  const item = ADMIN_NAV.find((n) =>
    n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href),
  );
  const crumbs: { label: string; href?: string }[] = [{ label: "Admin", href: "/admin" }];
  if (item && item.href !== "/admin") crumbs.push({ label: item.label, href: item.href });
  return crumbs;
}

/**
 * Administration shell — collapsible desktop sidebar, mobile drawer,
 * top bar with breadcrumbs, notification area and staff identity.
 * Never renders storefront navigation.
 */
export function AdminShell({ identity, children }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    setNotificationsOpen(false);
  }, [pathname]);

  const crumbs = breadcrumbFor(pathname);
  const initials = identity
    ? identity.fullName
        .split(/\s+/)
        .map((p) => p[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?"
    : "?";

  return (
    <div className="flex min-h-dvh bg-surface-warm">
      {/* Desktop sidebar */}
      <aside
        aria-label="Administration sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-ink-800 bg-ink-950 transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[72px]" : "w-[264px]"
        }`}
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
          <div className="absolute inset-y-0 left-0 w-[272px] bg-ink-950 shadow-2xl">
            <MobileSidebarClose onClose={() => setMobileOpen(false)} />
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

          {/* Notification area */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((o) => !o)}
              aria-expanded={notificationsOpen}
              aria-label="Notifications"
              className="relative rounded-md p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-800"
            >
              <Bell className="h-4.5 w-4.5" />
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-border-subtle bg-white p-4 shadow-pop">
                <p className="text-[11px] font-bold uppercase tracking-widest text-ink-400">
                  Notifications
                </p>
                <p className="mt-2 text-[13px] text-ink-500">
                  No notifications right now. Operational alerts arrive with the
                  orders and inventory modules.
                </p>
              </div>
            )}
          </div>

          {/* Staff identity */}
          <div className="flex items-center gap-3 border-l border-border-subtle pl-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-[13px] font-bold text-ink-900">
                {identity?.fullName ?? "Not signed in"}
              </p>
              <p className="max-w-[180px] truncate text-[11px] font-semibold text-ink-400">
                {identity
                  ? identity.roles.length > 0
                    ? identity.roles.join(" · ")
                    : "No role assigned"
                  : "Database not configured"}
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

        <main id="admin-main" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
