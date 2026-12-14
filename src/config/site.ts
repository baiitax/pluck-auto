export const siteConfig = {
  name: "Pluck Automobile",
  tagline: "Shop Smart. Drive Further.",
  description:
    "Pluck Automobile helps Nigerian drivers find, verify and order the right spare parts — part-number search, vehicle-fitment discovery and convenient ordering, starting with Chery Tiggo and a wider verified supplier catalogue.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://pluckautomobile.com",
  currency: "NGN",
  locale: "en-NG",
  /** WhatsApp number is intentionally not invented — configure via env when ready. */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@pluckautomobile.com",
  address: {
    line1: "Contact address placeholder",
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
  },
  social: {
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
    facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
    x: process.env.NEXT_PUBLIC_X_URL ?? "",
  },
  nav: [
    { label: "Shop", href: "/shop" },
    { label: "Vehicle Finder", href: "/vehicles" },
    { label: "Categories", href: "/categories" },
    { label: "Brands", href: "/brands" },
    { label: "Part Verification", href: "/contact#verification" },
    { label: "Support", href: "/contact" },
  ],
} as const;
