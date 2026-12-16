"use client";

import { SearchOverlay } from "@/components/search/search-overlay";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";
import { useCart } from "@/hooks/use-cart";
import { useScrollDirection } from "@/hooks/use-utils";
import { cn } from "@/lib/utils";
import { createBrowserClient } from "@supabase/ssr";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  Phone,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function SiteHeader() {
  const pathname = usePathname();
  const { count, open: openCart, lastAddedId } = useCart();
  const { hidden, scrolled } = useScrollDirection();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // null = not yet known (SSR renders the guest links — no hydration mismatch).
  const [authed, setAuthed] = useState<boolean | null>(null);

  // Track the shared cookie session so the header flips to the buyer
  // portal link the moment the user signs in (or out) anywhere.
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) {
      setAuthed(false);
      return;
    }
    let mounted = true;
    const supabase = createBrowserClient(url, anon);
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setAuthed(Boolean(data.session?.user));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthed(Boolean(session?.user));
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[70] transition-transform duration-300",
          hidden && !mobileOpen && "-translate-y-full",
        )}
      >
        {/* Announcement strip */}
        <div className="hidden bg-ink-950 text-white md:block">
          <div className="container-x flex h-9 items-center justify-between text-[12px]">
            <p className="flex items-center gap-2 text-ink-200">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden />
              Verified part-number search · Vehicle fitment assistance · Delivery across Nigeria
            </p>
            <div className="flex items-center gap-5">
              <Link href="/contact#verification" className="font-semibold text-gold-300 hover:text-gold-200">
                Request part verification
              </Link>
              <span className="text-ink-400">NGN ₦</span>
            </div>
          </div>
        </div>

        {/* Main bar */}
        <div
          className={cn(
            "border-b transition-all duration-300",
            scrolled
              ? "border-border-subtle bg-white/92 shadow-[0_4px_24px_rgb(18_18_21/0.07)] backdrop-blur-lg"
              : "border-transparent bg-white",
          )}
        >
          <div className="container-x flex h-16 items-center gap-3 md:h-[72px] md:gap-6">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-ink-800 transition hover:bg-ink-100 xl:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>

            <Link href="/" className="flex shrink-0 items-center" aria-label="Pluck Automobile home">
              <img
                src="/brand/pluck-logo-sm.png"
                alt="Pluck Automobile"
                width={168}
                height={61}
                className="hidden h-11 w-auto md:block"
              />
              <img
                src="/brand/pluck-mark.png"
                alt="Pluck Automobile"
                width={72}
                height={36}
                className="h-9 w-auto md:hidden"
              />
            </Link>

            <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 xl:flex">
              {siteConfig.nav.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href.split("?")[0] + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition",
                      active ? "text-brand-800" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                    )}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold-500"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-1.5 md:gap-2.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search products"
                className="group flex h-10 items-center gap-2 rounded-full border border-ink-200 bg-ink-50/70 px-3 text-ink-500 transition hover:border-brand-400 hover:bg-brand-50 md:w-52 lg:w-56 xl:w-64"
              >
                <Search className="h-4 w-4 shrink-0 text-brand-700" />
                <span className="hidden truncate text-[13px] md:block">Search parts…</span>
                <kbd className="ml-auto hidden rounded border border-ink-200 bg-white px-1.5 py-0.5 font-mono text-[10px] lg:block">
                  /
                </kbd>
              </button>

              <Link
                href="/contact"
                aria-label="Contact support"
                className="hidden h-10 w-10 items-center justify-center rounded-full border border-ink-200 text-ink-700 transition hover:border-brand-400 hover:text-brand-700 sm:flex"
              >
                <Phone className="h-4.5 w-4.5" />
              </Link>

              {/* Buyer account — guest gets sign in / sign up; a signed-in
                  buyer gets a direct link into their portal. */}
              {authed === true ? (
                <Link
                  href="/account"
                  className={cn(
                    "hidden h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition sm:flex",
                    pathname.startsWith("/account")
                      ? "bg-brand-50 text-brand-800 ring-1 ring-brand-200"
                      : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                  )}
                >
                  <User className="h-4 w-4" />
                  My account
                </Link>
              ) : (
                <>
                  <Link
                    href="/account/login"
                    className="hidden h-10 items-center rounded-full px-3 text-[13px] font-semibold text-ink-600 transition hover:bg-ink-100 hover:text-ink-900 sm:flex"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/account/signup"
                    className="hidden h-10 items-center rounded-full border border-ink-900/15 bg-white px-4 text-[13px] font-semibold text-ink-900 transition hover:border-brand-500 hover:text-brand-800 md:flex"
                  >
                    Sign up
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={openCart}
                aria-label={`Open cart, ${count} items`}
                className="relative flex h-10 items-center gap-2 rounded-full bg-brand-800 px-3.5 text-white transition hover:bg-brand-700"
              >
                <span className="relative">
                  <ShoppingCart className="h-4.5 w-4.5" />
                  <AnimatePresence>
                    {count > 0 && (
                      <motion.span
                        key={count}
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.4, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 500, damping: 24 }}
                        className="absolute -right-2 -top-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-extrabold text-ink-950"
                      >
                        {count}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className="hidden text-[13px] font-semibold md:block">Cart</span>
                {lastAddedId && (
                  <motion.span
                    layoutId="cart-ping"
                    className="absolute inset-0 rounded-full ring-2 ring-gold-400"
                    initial={{ opacity: 0.9, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.25 }}
                    transition={{ duration: 0.7 }}
                  />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[75] bg-ink-950/50 backdrop-blur-sm xl:hidden"
              onClick={() => setMobileOpen(false)}
            >
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", stiffness: 340, damping: 34 }}
                className="flex h-full w-[86%] max-w-sm flex-col bg-white"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
                  <img src="/brand/pluck-logo-sm.png" alt="Pluck Automobile" className="h-10 w-auto" />
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg p-2 text-ink-600 hover:bg-ink-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav aria-label="Mobile" className="flex flex-col gap-1 p-4">
                  {siteConfig.nav.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-xl px-4 py-3.5 text-[15px] font-semibold text-ink-800 transition hover:bg-brand-50 hover:text-brand-800"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
                {/* Buyer account — same guest/authed swap as the desktop bar */}
                {authed === true ? (
                  <div className="flex flex-col gap-2 px-4 pb-1">
                    <Link
                      href="/account"
                      className="flex h-11 items-center justify-center gap-2 rounded-full bg-brand-800 text-sm font-semibold text-white transition hover:bg-brand-700"
                    >
                      <User className="h-4 w-4" />
                      My account
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/account/orders"
                        className="flex h-10 items-center justify-center rounded-full border border-ink-200 text-[13px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
                      >
                        Orders
                      </Link>
                      <Link
                        href="/account/vehicles"
                        className="flex h-10 items-center justify-center rounded-full border border-ink-200 text-[13px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700"
                      >
                        Vehicles
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2 px-4 pb-1">
                    <Link
                      href="/account/login"
                      className="flex h-11 flex-1 items-center justify-center rounded-full border border-ink-200 text-sm font-semibold text-ink-700 transition hover:border-ink-300 hover:text-ink-900"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/account/signup"
                      className="flex h-11 flex-1 items-center justify-center rounded-full bg-brand-800 text-sm font-semibold text-white transition hover:bg-brand-700"
                    >
                      Sign up
                    </Link>
                  </div>
                )}
                <div className="mt-auto border-t border-border-subtle p-5">
                  <Badge tone="gold">Shop Smart. Drive Further.</Badge>
                  <p className="mt-3 text-xs leading-relaxed text-ink-500">
                    Can&apos;t find the part? Send us the part number and we&apos;ll verify
                    compatibility for your vehicle.
                  </p>
                  <Link
                    href="/contact#verification"
                    className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full bg-brand-800 text-sm font-semibold text-white"
                  >
                    Request Part Verification
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
