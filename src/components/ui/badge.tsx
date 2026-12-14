import { cn } from "@/lib/utils";
import type { AvailabilityStatus, PriceStatus } from "@/types";

const toneMap = {
  green: "bg-brand-50 text-brand-700 border-brand-200",
  gold: "bg-gold-50 text-gold-700 border-gold-200",
  neutral: "bg-ink-50 text-ink-600 border-ink-200",
  red: "bg-red-50 text-red-700 border-red-200",
  dark: "bg-ink-900 text-white border-ink-900",
} as const;

export type BadgeTone = keyof typeof toneMap;

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const availabilityConfig: Record<
  AvailabilityStatus,
  { label: string; tone: BadgeTone; dot: string }
> = {
  in_stock: { label: "In stock", tone: "green", dot: "bg-brand-500" },
  low_stock: { label: "Low stock", tone: "gold", dot: "bg-gold-500" },
  on_request: { label: "On request", tone: "neutral", dot: "bg-ink-400" },
  out_of_stock: { label: "Out of stock", tone: "red", dot: "bg-red-500" },
  unknown: { label: "Availability pending", tone: "neutral", dot: "bg-ink-300" },
};

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const cfg = availabilityConfig[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        toneMap[cfg.tone],
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} aria-hidden />
      {cfg.label}
    </span>
  );
}

const priceConfig: Record<PriceStatus, { label: string; tone: BadgeTone }> = {
  verified: { label: "Verified price", tone: "green" },
  unverified: { label: "Price pending", tone: "gold" },
  unavailable: { label: "Price on request", tone: "neutral" },
};

export function PriceBadge({ status }: { status: PriceStatus }) {
  const cfg = priceConfig[status];
  return (
    <span className={cn("rounded-full border px-2.5 py-1 text-[11px] font-semibold", toneMap[cfg.tone])}>
      {cfg.label}
    </span>
  );
}
