"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BadgeCheck,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Warehouse,
  X,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
  /** Routes that are explicitly not implemented yet (Phase 02B+). */
  pending?: boolean;
};

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, section: "Overview" },
  { href: "/admin/products", label: "Products", icon: Package, section: "Catalogue" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, section: "Operations", pending: true },
  { href: "/admin/inventory", label: "Inventory", icon: Warehouse, section: "Operations", pending: true },
  { href: "/admin/buyers", label: "Buyers", icon: BadgeCheck, section: "Operations", pending: true },
  { href: "/admin/suppliers", label: "Suppliers", icon: Truck, section: "Operations", pending: true },
  { href: "/admin/pricing", label: "Pricing", icon: Tags, section: "Operations", pending: true },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, section: "Intelligence", pending: true },
  { href: "/admin/audit-logs", label: "Audit logs", icon: ScrollText, section: "Intelligence" },
  { href: "/admin/staff", label: "Staff", icon: Users, section: "Administration", pending: true },
  { href: "/admin/settings", label: "Settings", icon: Settings, section: "Administration", pending: true },
];

type SidebarContentProps = {
  onNavigate?: () => void;
  collapsed?: boolean;
};

export function SidebarContent({ onNavigate, collapsed = false }: SidebarContentProps) {
  const pathname = usePathname();

  const sections = ADMIN_NAV.reduce<Record<string, AdminNavItem[]>>((acc, item) => {
    (acc[item.section] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="flex h-full flex-col">
      <div
        className={`flex items-center gap-3 border-b border-ink-800/80 px-5 py-5 ${collapsed ? "justify-center px-2" : ""}`}
      >
        <img
          src="/brand/pluck-mark.png"
          alt=""
          className="h-8 w-auto shrink-0 brightness-0 invert"
        />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-extrabold tracking-wide text-white">
              PLUCK AUTOMOBILE
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
              Administration
            </p>
          </div>
        )}
      </div>

      <nav aria-label="Administration" className="flex-1 overflow-y-auto px-3 py-4">
        {Object.entries(sections).map(([section, items]) => (
          <div key={section} className="mb-5">
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-500">
                {section}
              </p>
            )}
            <ul className="space-y-1">
              {items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-semibold transition ${
                        active
                          ? "bg-brand-700 text-white shadow-[inset_3px_0_0_0_var(--color-gold-400)]"
                          : "text-ink-300 hover:bg-ink-900/70 hover:text-white"
                      } ${collapsed ? "justify-center px-2" : ""}`}
                      aria-current={active ? "page" : undefined}
                    >
                      <item.icon className={`h-4.5 w-4.5 shrink-0 ${active ? "text-gold-300" : "text-ink-400"}`} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && item.pending && (
                        <span className="ml-auto rounded bg-ink-800 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-ink-400">
                          Soon
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={`border-t border-ink-800/80 px-5 py-4 ${collapsed ? "px-2" : ""}`}>
        {!collapsed && (
          <p className="text-[11px] leading-relaxed text-ink-500">
            Phase 02A — administration foundation. Operational modules arrive in
            subsequent phases.
          </p>
        )}
      </div>
    </div>
  );
}

export function MobileSidebarClose({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close navigation"
      className="absolute right-3 top-3 rounded-md p-1.5 text-ink-400 transition hover:bg-ink-800 hover:text-white"
    >
      <X className="h-5 w-5" />
    </button>
  );
}
