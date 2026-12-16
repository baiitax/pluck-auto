"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Tags } from "lucide-react";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { cn } from "@/lib/utils";

const SUPPLIER_NAV = [
  { href: "/admin/supplier", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/supplier/products", label: "Products", icon: Package },
  { href: "/admin/supplier/prices", label: "Prices", icon: Tags },
];

/**
 * Supplier portal shell — intentionally separate from the admin sidebar:
 * a SUPPLIER login must never be shown the administration modules.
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

  return (
    <div className="min-h-dvh bg-surface-warm">
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-white/92 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 md:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Pluck Automobile home">
            <img
              src="/brand/pluck-mark.png"
              alt=""
              width={40}
              height={24}
              className="h-7 w-auto"
            />
            <span className="hidden rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-brand-800 ring-1 ring-brand-200 sm:inline">
              Supplier portal
            </span>
          </Link>

          <nav aria-label="Supplier" className="ml-2 flex flex-1 items-center gap-1 overflow-x-auto">
            {SUPPLIER_NAV.map((item) => {
              const active =
                item.href === "/admin/supplier"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition",
                    active
                      ? "bg-brand-800 text-white"
                      : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <p className="text-[13px] font-bold leading-tight text-ink-900">
                {supplierName ?? "No supplier linked"}
              </p>
              <p className="text-[11.5px] leading-tight text-ink-500">
                {identity?.email ?? ""}
              </p>
            </div>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6">{children}</main>
    </div>
  );
}
