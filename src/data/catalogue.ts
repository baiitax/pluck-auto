import type {
  ProductBrand,
  ProductCategory,
  Supplier,
  VehicleMake,
  VehicleModel,
  VehicleVariant,
} from "@/types";

export const categories: ProductCategory[] = [
  {
    slug: "engine-components",
    name: "Engine Components",
    description:
      "Cylinders, crankshafts, pistons and core rotating-assembly components.",
  },
  {
    slug: "suspension-steering",
    name: "Suspension & Steering",
    description:
      "Arms, links, bushings, racks and components that keep handling precise.",
  },
  {
    slug: "brake-systems",
    name: "Brake Systems",
    description: "Pads, discs, calipers, lines and hydraulic components.",
  },
  {
    slug: "electrical-components",
    name: "Electrical Components",
    description: "Sensors, alternators, starters, wiring and control modules.",
  },
  {
    slug: "transmission",
    name: "Transmission",
    description: "Gearbox internals, mounts, clutch and drivetrain components.",
  },
  {
    slug: "body-parts",
    name: "Body Parts",
    description: "Panels, lamps, mirrors, trim and exterior fittings.",
  },
  {
    slug: "filters-maintenance",
    name: "Filters & Maintenance",
    description: "Oil, air, cabin and fuel filters plus service consumables.",
  },
  {
    slug: "engine-repair-kits",
    name: "Engine Repair Kits",
    description: "Gasket, seal and overhaul kits for engine rebuilds.",
  },
];

export const brands: ProductBrand[] = [
  { slug: "chery", name: "CHERY" },
  { slug: "jac", name: "JAC" },
  { slug: "jmc", name: "JMC" },
  { slug: "hongqi", name: "HONGQI" },
  { slug: "geely", name: "GEELY" },
  { slug: "mg", name: "MG" },
  { slug: "changan", name: "CHANGAN" },
  { slug: "byd", name: "BYD" },
  { slug: "baic", name: "BAIC" },
  { slug: "gwm", name: "GWM" },
  { slug: "saic", name: "SAIC" },
  { slug: "foton", name: "FOTON" },
];

/** Models listed only where catalogue records exist or are pending. */
export const vehicleMakes: VehicleMake[] = [
  { slug: "chery", name: "CHERY", priority: true },
  { slug: "jac", name: "JAC", priority: true },
  { slug: "jmc", name: "JMC", priority: true },
  { slug: "hongqi", name: "HONGQI", priority: true },
  { slug: "geely", name: "GEELY" },
  { slug: "mg", name: "MG" },
  { slug: "changan", name: "CHANGAN" },
  { slug: "byd", name: "BYD" },
  { slug: "baic", name: "BAIC" },
  { slug: "gwm", name: "GWM" },
  { slug: "saic", name: "SAIC" },
  { slug: "foton", name: "FOTON" },
];

export const vehicleModels: VehicleModel[] = [
  { slug: "tiggo", makeSlug: "chery", name: "Tiggo" },
  { slug: "arrizo5", makeSlug: "chery", name: "Arrizo 5" },
  { slug: "a5", makeSlug: "chery", name: "A5" },
  { slug: "s5", makeSlug: "jac", name: "S5" },
  { slug: "vigus", makeSlug: "jmc", name: "Vigus" },
  { slug: "jim-remax", makeSlug: "jmc", name: "JIM Remax" },
  { slug: "hs5", makeSlug: "hongqi", name: "HS5" },
];

/**
 * Variants are only listed where the supplier catalogue references them.
 * Engine codes are recorded from supplier records — never inferred.
 */
export const vehicleVariants: VehicleVariant[] = [
  {
    slug: "tiggo-default",
    modelSlug: "tiggo",
    engine: "Engine specification pending confirmation",
  },
  {
    slug: "arrizo5-15t",
    modelSlug: "arrizo5",
    engine: "1.5T",
    engineCode: "E4T15B",
  },
  { slug: "arrizo5-e4g16", modelSlug: "arrizo5", engineCode: "E4G16" },
  { slug: "a5-484j", modelSlug: "a5", engineCode: "484J" },
  { slug: "s5-20t", modelSlug: "s5", engine: "2.0T" },
  { slug: "vigus-default", modelSlug: "vigus" },
  { slug: "jim-remax-default", modelSlug: "jim-remax" },
  { slug: "hs5-default", modelSlug: "hs5" },
];

export const suppliers: Supplier[] = [
  {
    slug: "keyjoint",
    name: "Keyjoint",
    note: "Initial product-data reference and potential supplier. Not the owner or operator of this storefront.",
  },
  {
    slug: "pluck-catalogue",
    name: "Pluck Catalogue",
    note: "House catalogue of generic service parts — pricing, stock and exact fitment confirmed on request.",
  },
];
