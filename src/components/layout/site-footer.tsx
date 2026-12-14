import { categories, brands } from "@/data/catalogue";
import { siteConfig } from "@/config/site";
import Link from "next/link";
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Twitter } from "lucide-react";

const supportLinks = [
  { label: "Contact & support", href: "/contact" },
  { label: "Part verification request", href: "/contact#verification" },
  { label: "How ordering works", href: "/about#ordering" },
  { label: "Delivery information", href: "/policies/returns#delivery" },
  { label: "Returns policy", href: "/policies/returns" },
  { label: "FAQs", href: "/contact#faq" },
];

const legalLinks = [
  { label: "Privacy policy", href: "/policies/privacy" },
  { label: "Terms & conditions", href: "/policies/terms" },
  { label: "Returns policy", href: "/policies/returns" },
];

export function SiteFooter() {
  const socials = [
    { label: "Instagram", href: siteConfig.social.instagram, icon: Instagram },
    { label: "Facebook", href: siteConfig.social.facebook, icon: Facebook },
    { label: "X", href: siteConfig.social.x, icon: Twitter },
  ].filter((s) => s.href);

  return (
    <footer className="mt-20 border-t border-ink-800 bg-ink-950 text-ink-200">
      <div className="container-x grid gap-6 py-14 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-12 lg:gap-7 xl:gap-10">
        <div className="min-w-0 lg:col-span-4 xl:col-span-3">
          <img src="/brand/pluck-logo.png" alt="Pluck Automobile" className="h-20 w-auto" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-400">
            Pluck Automobile helps Nigerian drivers find, verify and order the right spare parts —
            with part-number search, vehicle-fitment discovery and straightforward ordering.
          </p>
          <p className="mt-4 font-display text-sm font-bold text-gold-400">{siteConfig.tagline}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2.5">
              {socials.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-700 text-ink-300 transition hover:border-gold-500 hover:text-gold-400"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 lg:col-span-2">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">Shop</h3>
          <ul className="space-y-2.5 text-sm">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/categories/${c.slug}`} className="break-words text-ink-400 transition hover:text-gold-300">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-2">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">Vehicle brands</h3>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm lg:grid-cols-1">
            {brands.map((b) => (
              <li key={b.slug}>
                <Link href={`/brands/${b.slug}`} className="break-words text-ink-400 transition hover:text-gold-300">
                  {b.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-2">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">Support</h3>
          <ul className="space-y-2.5 text-sm">
            {supportLinks.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="break-words text-ink-400 transition hover:text-gold-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-2 xl:col-span-3">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white">Contact</h3>
          <ul className="space-y-3 text-sm text-ink-400">
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
              <a href={`mailto:${siteConfig.supportEmail}`} className="transition hover:text-gold-300">
                {siteConfig.supportEmail}
              </a>
            </li>
            <li className="flex gap-2.5">
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
              <span>
                WhatsApp:{" "}
                {siteConfig.whatsapp ? (
                  <a
                    href={`https://wa.me/${siteConfig.whatsapp.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-gold-300"
                  >
                    Chat with us
                  </a>
                ) : (
                  <span className="text-ink-500">not configured yet</span>
                )}
              </span>
            </li>
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
              <span>
                {siteConfig.address.line1}
                <br />
                {siteConfig.address.city}, {siteConfig.address.state}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ink-800">
        <div className="container-x flex flex-col items-center justify-between gap-3 pb-24 pt-5 text-xs text-ink-500 md:flex-row md:pb-5">
          <p>© {new Date().getFullYear()} {siteConfig.name}. All rights reserved.</p>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1">
            {legalLinks.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="transition hover:text-gold-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
