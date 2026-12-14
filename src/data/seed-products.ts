import type { Product } from "@/types";

/**
 * Phase 01 seed catalogue — nine records derived from the verified public
 * Keyjoint product register.
 *
 * Rules honoured here:
 *  - Supplier product names and part numbers preserved verbatim.
 *  - No invented specifications, prices, stock or warranties.
 *  - Incomplete records are marked awaiting_verification.
 *  - This is a seed, not the complete supplier inventory.
 */

const now = "2026-12-14T09:00:00.000Z";

export const seedProducts: Product[] = [
  {
    id: "seed-jac-s5-timing-kit",
    slug: "jac-s5-20t-timing-kit",
    name: "JAC S5 2.0T Timing Kit",
    supplierName: "JAC S5 2.0T TIMING KIT",
    partNumber: undefined,
    brandSlug: "jac",
    categorySlug: "engine-components",
    description:
      "Timing kit listed by the supplier for the JAC S5 2.0T. Component breakdown, belt/chain specification and engine-code fitment are pending supplier confirmation — contact our team to verify before ordering.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [
      {
        makeSlug: "jac",
        modelName: "S5",
        engines: ["2.0T"],
        verification: "approximate",
      },
    ],
    identifiers: [{ type: "supplier_sku", value: "JAC S5 2.0T TIMING KIT", verified: false }],
    media: [
      {
        src: "/products/placeholder-timing-kit.svg",
        alt: "Placeholder for JAC S5 2.0T Timing Kit — verified product photograph pending",
        width: 800,
        height: 800,
        permission: "placeholder",
        source: "Awaiting supplier image",
        kind: "placeholder",
      },
    ],
    publication: "awaiting_verification",
    verificationNote:
      "Component list, part numbers and fitment details awaiting supplier confirmation.",
    supplierSlug: "keyjoint",
    createdAt: now,
    featured: true,
  },
  {
    id: "seed-jac-s5-piston-kit",
    slug: "jac-s5-20t-piston-kit-1004011gd030",
    name: "JAC S5 2.0T Piston Kit 1004011GD030",
    supplierName: "JAC S5 2.0T PISTON KIT 1004011GD030",
    partNumber: "1004011GD030",
    brandSlug: "jac",
    categorySlug: "engine-components",
    description:
      "Piston kit for the JAC S5 2.0T carrying part number 1004011GD030. Bore size, ring set contents and confirmed engine-code compatibility are pending supplier confirmation.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [
      {
        makeSlug: "jac",
        modelName: "S5",
        engines: ["2.0T"],
        verification: "approximate",
      },
    ],
    identifiers: [
      { type: "part_number", value: "1004011GD030", verified: true },
      { type: "supplier_sku", value: "JAC S5 2.0T PISTON KIT 1004011GD030", verified: false },
    ],
    media: [
      {
        src: "/products/placeholder-piston-kit.svg",
        alt: "Placeholder for JAC S5 2.0T Piston Kit 1004011GD030 — verified product photograph pending",
        width: 800,
        height: 800,
        permission: "placeholder",
        source: "Awaiting supplier image",
        kind: "placeholder",
      },
    ],
    publication: "awaiting_verification",
    verificationNote:
      "Kit contents and exact engine compatibility awaiting supplier confirmation.",
    supplierSlug: "keyjoint",
    createdAt: now,
    featured: true,
  },
  {
    id: "seed-chery-arrizo5-cylinder-head",
    slug: "chery-arrizo5-cylinder-head-e4g16-1003010",
    name: "Chery Arrizo5 Cylinder Head E4G16-1003010",
    supplierName: "Chery Arrizo5 Cylinder Head E4G16-1003010",
    partNumber: "E4G16-1003010",
    brandSlug: "chery",
    categorySlug: "engine-components",
    description:
      "Cylinder head listed for the Chery Arrizo5 with part number E4G16-1003010, referencing the E4G16 engine family. Valve train configuration and machining details are pending supplier confirmation.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [
      {
        makeSlug: "chery",
        modelName: "Arrizo 5",
        engines: ["E4G16"],
        verification: "approximate",
      },
    ],
    identifiers: [
      { type: "part_number", value: "E4G16-1003010", verified: true },
      { type: "supplier_sku", value: "Chery Arrizo5 Cylinder Head E4G16-1003010", verified: false },
    ],
    media: [
      {
        src: "/products/placeholder-cylinder-head.svg",
        alt: "Placeholder for Chery Arrizo5 Cylinder Head E4G16-1003010 — verified product photograph pending",
        width: 800,
        height: 800,
        permission: "placeholder",
        source: "Awaiting supplier image",
        kind: "placeholder",
      },
    ],
    publication: "awaiting_verification",
    verificationNote:
      "Machining specification and full fitment list awaiting supplier confirmation.",
    supplierSlug: "keyjoint",
    createdAt: now,
    featured: true,
  },
  {
    id: "seed-chery-a5-crankshaft",
    slug: "chery-a5-crankshaft-484j-1005011",
    name: "Chery A5 / MVM 530 Crankshaft 484J-1005011",
    supplierName: "Chery A5 / MVM 530 Crankshaft 484J-1005011",
    partNumber: "484J-1005011",
    brandSlug: "chery",
    categorySlug: "engine-components",
    description:
      "Crankshaft listed for the Chery A5 and MVM 530 with part number 484J-1005011, referencing the 484J engine family. Journal dimensions and complete vehicle fitment are pending supplier confirmation.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [
      {
        makeSlug: "chery",
        modelName: "A5",
        engines: ["484J"],
        verification: "approximate",
      },
    ],
    identifiers: [
      { type: "part_number", value: "484J-1005011", verified: true },
      { type: "supplier_sku", value: "Chery A5 / MVM 530 Crankshaft 484J-1005011", verified: false },
    ],
    media: [
      {
        src: "/products/placeholder-crankshaft.svg",
        alt: "Placeholder for Chery A5 / MVM 530 Crankshaft 484J-1005011 — verified product photograph pending",
        width: 800,
        height: 800,
        permission: "placeholder",
        source: "Awaiting supplier image",
        kind: "placeholder",
      },
    ],
    publication: "awaiting_verification",
    verificationNote:
      "MVM 530 cross-reference and journal specification awaiting supplier confirmation.",
    supplierSlug: "keyjoint",
    createdAt: now,
    featured: true,
  },
  {
    id: "seed-206000096aa",
    slug: "206000096aa",
    name: "206000096AA",
    supplierName: "206000096AA",
    partNumber: "206000096AA",
    categorySlug: "filters-maintenance",
    description:
      "Supplier record 206000096AA. Product identity, vehicle application and category are unconfirmed — no image, price or specification is published until the record is verified.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [],
    identifiers: [{ type: "part_number", value: "206000096AA", verified: false }],
    media: [],
    publication: "awaiting_verification",
    verificationNote:
      "Product identity unconfirmed. No image will be selected until identity is confirmed.",
    supplierSlug: "keyjoint",
    createdAt: now,
  },
  {
    id: "seed-chery-arrizo5-engine-repair-kit",
    slug: "chery-arrizo5-15t-e4t15b-engine-repair-kit",
    name: "Chery Arrizo5 1.5T E4T15B Engine Repair Kit",
    supplierName: "Chery Arrizo5 1.5T E4T15B Engine Repair Kit",
    partNumber: undefined,
    brandSlug: "chery",
    categorySlug: "engine-repair-kits",
    description:
      "Engine repair kit listed for the Chery Arrizo5 1.5T with engine code E4T15B. Gasket and seal contents are pending supplier confirmation.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [
      {
        makeSlug: "chery",
        modelName: "Arrizo 5",
        years: undefined,
        engines: ["E4T15B", "1.5T"],
        verification: "approximate",
      },
    ],
    identifiers: [
      { type: "supplier_sku", value: "Chery Arrizo5 1.5T E4T15B Engine Repair Kit", verified: false },
    ],
    media: [
      {
        src: "/products/placeholder-engine-repair-kit.svg",
        alt: "Placeholder for Chery Arrizo5 1.5T E4T15B Engine Repair Kit — verified product photograph pending",
        width: 800,
        height: 800,
        permission: "placeholder",
        source: "Awaiting supplier image",
        kind: "placeholder",
      },
    ],
    publication: "awaiting_verification",
    verificationNote: "Kit contents awaiting supplier confirmation.",
    supplierSlug: "keyjoint",
    createdAt: now,
    featured: true,
  },
  {
    id: "seed-jmc-vigus",
    slug: "jmc-vigus",
    name: "JMC Vigus",
    supplierName: "JMC VIGUS",
    brandSlug: "jmc",
    categorySlug: "body-parts",
    description:
      "The supplier register lists the JMC VIGUS model with product information pending. Parts for this model are being catalogued — submit a part request and our team will confirm availability.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [{ makeSlug: "jmc", modelName: "Vigus", verification: "unverified" }],
    identifiers: [{ type: "supplier_sku", value: "JMC VIGUS", verified: false }],
    media: [
      {
        src: "/vehicles/jmc-vigus.svg",
        alt: "Vehicle landing visual for JMC Vigus — not an illustration of a specific spare part",
        width: 1200,
        height: 750,
        permission: "placeholder",
        source: "Neutral vehicle visual pending licensed imagery",
        kind: "vehicle",
      },
    ],
    publication: "awaiting_verification",
    verificationNote: "Product information pending from supplier.",
    supplierSlug: "keyjoint",
    createdAt: now,
  },
  {
    id: "seed-jmc-jim-remax",
    slug: "jmc-jim-remax",
    name: "JMC JIM Remax",
    supplierName: "JMC JIM REMAX",
    brandSlug: "jmc",
    categorySlug: "body-parts",
    description:
      "The supplier register lists the JMC JIM REMAX model with product information pending. Parts for this model are being catalogued — submit a part request and our team will confirm availability.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [{ makeSlug: "jmc", modelName: "JIM Remax", verification: "unverified" }],
    identifiers: [{ type: "supplier_sku", value: "JMC JIM REMAX", verified: false }],
    media: [
      {
        src: "/vehicles/jmc-jim-remax.svg",
        alt: "Vehicle landing visual for JMC JIM Remax — not an illustration of a specific spare part",
        width: 1200,
        height: 750,
        permission: "placeholder",
        source: "Neutral vehicle visual pending licensed imagery",
        kind: "vehicle",
      },
    ],
    publication: "awaiting_verification",
    verificationNote: "Product information pending from supplier.",
    supplierSlug: "keyjoint",
    createdAt: now,
  },
  {
    id: "seed-hongqi-hs5",
    slug: "hongqi-hs5",
    name: "Hongqi HS5",
    supplierName: "HONGQI HS5",
    brandSlug: "hongqi",
    categorySlug: "body-parts",
    description:
      "The supplier register lists the HONGQI HS5 model with product information pending. Parts for this model are being catalogued — submit a part request and our team will confirm availability.",
    specs: [],
    priceNgn: null,
    priceStatus: "unavailable",
    availability: "unknown",
    fitments: [{ makeSlug: "hongqi", modelName: "HS5", verification: "unverified" }],
    identifiers: [{ type: "supplier_sku", value: "HONGQI HS5", verified: false }],
    media: [
      {
        src: "/vehicles/hongqi-hs5.svg",
        alt: "Vehicle landing visual for Hongqi HS5 — not an illustration of a specific spare part",
        width: 1200,
        height: 750,
        permission: "placeholder",
        source: "Neutral vehicle visual pending licensed imagery",
        kind: "vehicle",
      },
    ],
    publication: "awaiting_verification",
    verificationNote: "Product information pending from supplier.",
    supplierSlug: "keyjoint",
    createdAt: now,
  },
];
