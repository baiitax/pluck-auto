import type { Metadata } from "next";

/**
 * Administration root — admin-only metadata. Storefront chrome is NOT applied
 * here (it lives in src/app/(storefront)/layout.tsx), so admin pages never
 * inherit the customer header, footer, cart or mobile navigation.
 */
export const metadata: Metadata = {
  title: {
    default: "Administration",
    template: "%s · Pluck Admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
