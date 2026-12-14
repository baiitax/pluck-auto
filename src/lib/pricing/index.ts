import type { CartLine, PriceStatus } from "@/types";

const formatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function formatNgn(amount: number): string {
  return formatter.format(amount).replace("NGN", "₦");
}

/**
 * A line is purchasable only when its price is verified server-side and its
 * availability status allows ordering.
 */
export function isPurchasable(
  line: Pick<CartLine, "priceStatus" | "priceNgn" | "availability"> | { priceStatus: PriceStatus; priceNgn?: number | null; availability: CartLine["availability"] },
): boolean {
  return (
    line.priceStatus === "verified" &&
    typeof line.priceNgn === "number" &&
    line.priceNgn > 0 &&
    (line.availability === "in_stock" || line.availability === "low_stock")
  );
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines
    .filter(isPurchasable)
    .reduce((sum, line) => sum + (line.priceNgn ?? 0) * line.quantity, 0);
}

export function blockedLines(lines: CartLine[]): CartLine[] {
  return lines.filter((l) => !isPurchasable(l));
}

export const priceStatusLabels: Record<PriceStatus, string> = {
  verified: "Verified price",
  unverified: "Price pending verification",
  unavailable: "Price on request",
};
