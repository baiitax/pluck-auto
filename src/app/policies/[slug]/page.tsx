import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";

const policies: Record<
  string,
  { title: string; updated: string; sections: { h: string; p: string[] }[] }
> = {
  privacy: {
    title: "Privacy Policy",
    updated: "14 December 2026",
    sections: [
      {
        h: "What we collect",
        p: [
          "When you place an order or submit a part-verification request, we collect the details you provide: name, phone number, email, delivery address and information about your vehicle and the parts you need.",
          "We use localStorage in your browser to remember your cart and recent searches. This data stays on your device unless you place an order.",
        ],
      },
      {
        h: "How we use it",
        p: [
          "To fulfil orders, verify part compatibility, respond to your requests and improve the storefront.",
          "We do not sell your personal data. We do not use your data for unrelated marketing without consent.",
        ],
      },
      {
        h: "Storage & retention",
        p: [
          "Order and request records are stored in our database (Supabase) when connected. Retention is limited to what is needed for order support and legal obligations.",
        ],
      },
      {
        h: "Your rights",
        p: [
          "You can request access to, correction of, or deletion of your personal data by contacting us at support@pluckautomobile.com.",
        ],
      },
      {
        h: "Cookies",
        p: [
          "The storefront does not set advertising cookies. Essential local storage is used for cart persistence and search history.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    updated: "14 December 2026",
    sections: [
      {
        h: "About these terms",
        p: [
          "These terms govern your use of the Pluck Automobile storefront. By placing an order or submitting a request, you agree to them.",
        ],
      },
      {
        h: "Product records",
        p: [
          "Product information is sourced from supplier records. Specifications, fitment and pricing are published only when verified; incomplete records are clearly marked as awaiting verification.",
          "Please verify your vehicle's model, year and engine specification before ordering. Our team can assist with part compatibility verification.",
        ],
      },
      {
        h: "Orders & payment",
        p: [
          "Prices are validated server-side before an order is created. Items without a verified price or confirmed availability cannot be purchased directly and are converted into a quote request.",
          "No payment is processed until availability and price are confirmed. Paystack integration is prepared but not yet enabled.",
        ],
      },
      {
        h: "Shipping & delivery",
        p: [
          "Delivery options and costs are confirmed before payment. Estimated fulfilment times, where shown, are based on supplier information and may vary.",
        ],
      },
      {
        h: "Liability",
        p: [
          "Fitment verification assistance is provided in good faith based on available records. Final responsibility for confirming compatibility before installation rests with you or your mechanic, in line with the returns policy.",
        ],
      },
    ],
  },
  returns: {
    title: "Returns, Delivery & Warranty",
    updated: "14 December 2026",
    sections: [
      {
        h: "Delivery",
        p: [
          "We deliver across Nigeria. Delivery options and estimated costs are shown at checkout and confirmed before payment. Pickup is available where configured.",
          "Estimated fulfilment times are displayed on product pages only when verified for that SKU.",
        ],
      },
      {
        h: "Returns",
        p: [
          "Uninstalled, unused parts in their original packaging can be returned within 7 days of delivery, subject to inspection.",
          "Because spare parts are vehicle-specific, we strongly recommend confirming compatibility with our team before ordering. Returns for incorrect fitment caused by unverified vehicle details may be subject to restocking charges.",
          "To start a return, contact us with your order reference (PLK-…) and the part number.",
        ],
      },
      {
        h: "Warranty",
        p: [
          "Warranty terms are shown per product only when confirmed by the supplier for that SKU. Where no warranty is stated, none is implied.",
          "We do not claim authorized dealership status or genuine-OEM status for any brand unless explicitly confirmed in the product record.",
        ],
      },
      {
        h: "Refunds",
        p: [
          "Approved refunds are issued to the original payment method within 7 working days of the returned part passing inspection.",
        ],
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = policies[slug];
  if (!policy) return { title: "Policy not found" };
  return {
    title: policy.title,
    alternates: { canonical: `/policies/${slug}` },
  };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = policies[slug];
  if (!policy) notFound();

  return (
    <div className="container-x pb-20 pt-24 md:pt-28">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-ink-400">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-ink-600">{policy.title}</span>
      </nav>

      <header className="max-w-2xl">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 md:text-4xl">
          {policy.title}
        </h1>
        <p className="mt-2 text-sm text-ink-500">Last updated {policy.updated}</p>
      </header>

      <div className="mt-8 max-w-3xl space-y-7">
        {policy.sections.map((s) => (
          <section key={s.h} className="surface-card p-6">
            <h2 className="font-display text-base font-extrabold text-ink-950">{s.h}</h2>
            <div className="mt-2.5 space-y-2.5">
              {s.p.map((para, i) => (
                <p key={i} className="text-sm leading-relaxed text-ink-600">
                  {para}
                </p>
              ))}
            </div>
          </section>
        ))}
        <p className="text-sm text-ink-500">
          Questions about this policy?{" "}
          <Link href="/contact" className="font-semibold text-brand-700 underline">
            Contact our team
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
