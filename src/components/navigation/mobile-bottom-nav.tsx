"use client";

import { siteConfig } from "@/config/site";
import { useCart } from "@/hooks/use-cart";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, LayoutGrid, ShoppingCart, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop", icon: LayoutGrid },
  { href: "/vehicles", label: "Find Parts", icon: Wrench },
  { href: "/cart", label: "Cart", icon: ShoppingCart },
];

/** Mobile bottom navigation with animated cart count. */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { count } = useCart();

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-[65] border-t border-border-subtle bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-semibold transition",
                  active ? "text-brand-800" : "text-ink-400 hover:text-ink-700",
                )}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {href === "/cart" && count > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[9px] font-extrabold text-ink-950">
                      {count}
                    </span>
                  )}
                </span>
                {label}
                {active && (
                  <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-gold-500" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <span className="sr-only">{siteConfig.name} bottom navigation</span>
    </nav>
  );
}
