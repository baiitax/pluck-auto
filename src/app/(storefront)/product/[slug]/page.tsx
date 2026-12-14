import { ProductGallery } from "@/components/products/product-gallery";
import { PurchasePanel } from "@/components/products/purchase-panel";
import { ProductCard } from "@/components/products/product-card";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/ui/feedback";
import { getBrand, getCategory, getProductBySlug, getRelatedProducts, getSupplier } from "@/lib/catalogue";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Car,
  ChevronRight,
  PackageCheck,
  RotateCcw,
  Truck,
} from "lucide-react";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const description =
    product.description.length > 155
      ? `${product.description.slice(0, 152)}…`
      : product.description;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      images: product.media[0] ? [{ url: product.media[0].src }] : undefined,
    },
  };
}

const verificationLabel: Record<string, string> = {
  verified: "Verified fitment",
  approximate: "Approximate match — confirm before ordering",
  unverified: "Fitment unverified",
};

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const category = getCategory(product.categorySlug);
  const brand = product.brandSlug ? getBrand(product.brandSlug) : undefined;
  const supplier = getSupplier(product.supplierSlug);
  const related = getRelatedProducts(product, 4);

  // Structured data only when the relevant commercial fields are verified.
  const structuredData =
    product.priceStatus === "verified" && typeof product.priceNgn === "number"
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          sku: product.partNumber ?? product.slug,
          description: product.description,
          brand: brand ? { "@type": "Brand", name: brand.name } : undefined,
          image: product.media[0]?.src,
          offers: {
            "@type": "Offer",
            priceCurrency: "NGN",
            price: product.priceNgn,
            availability:
              product.availability === "in_stock"
                ? "https://schema.org/InStock"
                : "https://schema.org/PreOrder",
          },
        }
      : null;

  return (
    <div className="container-x pb-16 pt-24 md:pt-28">
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}

      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-ink-400">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/shop" className="hover:text-brand-700">Shop</Link>
        {category && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link href={`/categories/${category.slug}`} className="hover:text-brand-700">
              {category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-ink-600">{product.name}</span>
      </nav>

      <Link
        href="/shop"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to catalogue
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <ProductGallery media={product.media} productName={product.name} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {brand && <Badge tone="dark">{brand.name}</Badge>}
            {category && (
              <Link href={`/categories/${category.slug}`}>
                <Badge tone="green">{category.name}</Badge>
              </Link>
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-ink-950 md:text-[2rem]">
            {product.name}
          </h1>

          <p className="mt-2 font-mono text-sm text-ink-500">
            Supplier name: <span className="text-ink-700">{product.supplierName}</span>
          </p>

          {product.partNumber && (
            <p className="mt-1 font-mono text-sm text-ink-500">
              Part number:{" "}
              <span className="rounded bg-ink-100 px-1.5 py-0.5 font-bold text-ink-800">
                {product.partNumber}
              </span>
            </p>
          )}

          <div className="mt-5">
            <PurchasePanel product={product} />
          </div>
        </div>
      </div>

      {/* Detail sections */}
      <div className="mt-12 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <section className="surface-card p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950">Product description</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-600">{product.description}</p>
            {product.verificationNote && (
              <div className="mt-4 rounded-xl border border-gold-200 bg-gold-50 p-4">
                <p className="text-[13px] leading-relaxed text-gold-900">
                  <strong>Verification status:</strong> {product.verificationNote}
                </p>
              </div>
            )}
          </section>

          <section className="surface-card p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950">
              Technical specifications
            </h2>
            {product.specs.length > 0 ? (
              <dl className="mt-3 divide-y divide-border-subtle">
                {product.specs.map((s) => (
                  <div key={s.label} className="flex justify-between gap-6 py-2.5 text-sm">
                    <dt className="text-ink-500">{s.label}</dt>
                    <dd className="text-right font-semibold text-ink-900">{s.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-ink-500">
                No supplier-confirmed specifications published for this record yet. We don&apos;t
                publish inferred specs —{" "}
                <Link href="/contact#verification" className="font-semibold text-brand-700 underline">
                  request verification
                </Link>{" "}
                and our team will confirm the details.
              </p>
            )}
          </section>

          <section className="surface-card p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink-950">
              <Car className="h-5 w-5 text-brand-700" /> Compatibility information
            </h2>
            {product.fitments.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {product.fitments.map((f, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink-900">
                        {f.makeSlug.toUpperCase()} {f.modelName}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {[...(f.years ?? []), ...(f.engines ?? [])].join(" · ") ||
                          "Year/engine details pending"}
                      </p>
                    </div>
                    <Badge tone={f.verification === "verified" ? "green" : f.verification === "approximate" ? "gold" : "neutral"}>
                      {verificationLabel[f.verification]}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-500">
                No fitment records for this product yet — vehicle application is unconfirmed.
              </p>
            )}
            <div className="mt-4 rounded-xl bg-ink-50 p-4 text-[13px] leading-relaxed text-ink-600">
              <strong className="text-ink-800">Please verify your vehicle&apos;s model, year and
              engine specification before ordering.</strong> Our team can assist with part
              compatibility verification.
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="surface-card p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950">
              Delivery & order information
            </h2>
            <ul className="mt-3 space-y-3 text-sm text-ink-600">
              <li className="flex gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                Delivery across Nigeria — options and costs confirmed at checkout.
              </li>
              <li className="flex gap-2.5">
                <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                Supplier-dependent items are confirmed for availability before payment.
              </li>
              <li className="flex gap-2.5">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                Returns accepted per our{" "}
                <Link href="/policies/returns" className="font-semibold text-brand-700 underline">
                  returns policy
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="surface-card p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink-950">
              <BadgeCheck className="h-5 w-5 text-brand-700" /> Traceability
            </h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Source supplier</dt>
                <dd className="text-right font-semibold text-ink-900">{supplier?.name ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Record status</dt>
                <dd className="text-right font-semibold text-ink-900 capitalize">
                  {product.publication.replace("_", " ")}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Image rights</dt>
                <dd className="text-right font-semibold text-ink-900 capitalize">
                  {product.media[0]?.permission ?? "pending"}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[12px] leading-relaxed text-ink-400">
              Supplier records are referenced for product data. Pluck Automobile operates this
              storefront independently.
            </p>
          </section>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeading
            eyebrow="Keep looking"
            title="Related products"
            action={
              <Link href="/shop" className="text-sm font-bold text-brand-700 hover:underline">
                View all →
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
