"use client";

import { siteConfig } from "@/config/site";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MessageCircle, ShieldCheck } from "lucide-react";

/**
 * WhatsApp shortcut — only rendered when NEXT_PUBLIC_WHATSAPP_NUMBER is
 * configured. No business phone number is invented.
 */
export function WhatsAppButton() {
  if (!siteConfig.whatsapp) return null;
  const digits = siteConfig.whatsapp.replace(/[^0-9]/g, "");
  if (!digits) return null;

  return (
    <a
      href={`https://wa.me/${digits}?text=${encodeURIComponent(
        "Hello Pluck Automobile, I need help finding a spare part.",
      )}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Pluck Automobile on WhatsApp"
      className="fixed bottom-20 right-4 z-[60] flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-pop transition hover:scale-105 lg:bottom-6"
    >
      <MessageCircle className="h-6 w-6" />
    </a>
  );
}

/** Floating part-verification shortcut on catalogue-heavy routes. */
export function VerificationFab() {
  const pathname = usePathname();
  if (!pathname?.startsWith("/shop") && !pathname?.startsWith("/product")) return null;
  return (
    <Link
      href="/contact#verification"
      className="fixed bottom-20 left-4 z-[60] hidden items-center gap-2 rounded-full border border-gold-300 bg-gold-50 px-4 py-2.5 text-[13px] font-bold text-gold-800 shadow-pop transition hover:bg-gold-100 lg:flex"
    >
      <ShieldCheck className="h-4 w-4" />
      Verify a part
    </Link>
  );
}
