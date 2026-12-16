"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/vehicles", label: "Vehicles" },
  { href: "/account/profile", label: "Profile" },
];

/**
 * Buyer dashboard sub-navigation. Active state is derived from the path:
 * exact match for Overview, prefix match for the sections (so
 * /account/orders/<id> keeps Orders highlighted).
 */
export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Account sections"
      className="mb-6 flex flex-wrap gap-2 border-b border-border-subtle pb-4"
    >
      {ITEMS.map((item) => {
        const active =
          item.href === "/account" ? pathname === "/account" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-[13px] font-semibold transition ${
              active
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-border-subtle bg-white text-ink-600 hover:border-brand-300 hover:text-brand-700"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
