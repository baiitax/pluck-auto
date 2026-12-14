#!/usr/bin/env node
/**
 * Generates the Phase 01 SVG asset set:
 *  - Clearly-labelled product placeholders (no substitute photography)
 *  - Neutral vehicle landing visuals (not part illustrations)
 *  - Category cover art for merchandising cards
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const GREEN = "#144333";
const GREEN_DEEP = "#0f3327";
const GOLD = "#d4952a";
const GOLD_SOFT = "#e9c46c";
const PAPER = "#f7f5f0";
const LINE = "#dcd7cc";

const dirs = [
  "public/products",
  "public/vehicles",
  "public/categories",
  "public/placeholders",
];
for (const d of dirs) await mkdir(path.resolve(d), { recursive: true });

function svg({ w, h, body, label, sub, badge = "IMAGE PENDING VERIFICATION" }) {
  const fontSizeLabel = Math.round(w * 0.036);
  const fontSizeSub = Math.round(w * 0.022);
  const fontSizeBadge = Math.round(w * 0.017);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label.replaceAll("&","&amp;")} — placeholder artwork">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fbfaf7"/>
      <stop offset="1" stop-color="${PAPER}"/>
    </linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="${LINE}" stroke-width="1" opacity="0.45"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#grid)"/>
  <g opacity="0.9">${body}</g>
  <rect x="${w * 0.06}" y="${h * 0.82}" width="${w * 0.88}" height="${h * 0.11}" rx="10" fill="#ffffff" stroke="${LINE}"/>
  <text x="${w * 0.09}" y="${h * 0.865}" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSizeLabel}" font-weight="700" fill="${GREEN_DEEP}">${label.replaceAll("&","&amp;")}</text>
  <text x="${w * 0.09}" y="${h * 0.9}" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSizeSub}" fill="#6b6b75">${sub.replaceAll("&","&amp;")}</text>
  <g>
    <rect x="${w * 0.6}" y="${h * 0.05}" width="${w * 0.34}" height="${h * 0.06}" rx="${h * 0.03}" fill="${GREEN}" opacity="0.92"/>
    <text x="${w * 0.77}" y="${h * 0.05 + h * 0.04}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSizeBadge}" font-weight="700" letter-spacing="1.5" fill="${GOLD_SOFT}">${badge}</text>
  </g>
</svg>
`;
}

/* ── Shared part silhouettes (generic geometry — clearly placeholder art) ─── */

const timingKit = `
  <circle cx="400" cy="340" r="150" fill="none" stroke="${GREEN}" stroke-width="26"/>
  <circle cx="400" cy="340" r="86" fill="none" stroke="${GOLD}" stroke-width="14"/>
  <circle cx="400" cy="340" r="34" fill="${GREEN}"/>
  <g stroke="${GREEN}" stroke-width="12" stroke-linecap="round">
    <path d="M400 150 v-46"/><path d="M400 530 v46"/><path d="M210 340 h-46"/><path d="M590 340 h46"/>
    <path d="M266 206 l-33 -33"/><path d="M534 474 l33 33"/><path d="M534 206 l33 -33"/><path d="M266 474 l-33 33"/>
  </g>
  <rect x="620" y="250" width="120" height="180" rx="16" fill="none" stroke="${GREEN}" stroke-width="16"/>
  <path d="M640 290 h80 M640 330 h80 M640 370 h80" stroke="${GOLD}" stroke-width="8" stroke-linecap="round"/>
`;

const pistonKit = `
  <rect x="300" y="140" width="200" height="240" rx="22" fill="none" stroke="${GREEN}" stroke-width="22"/>
  <path d="M310 210 h180 M310 250 h180" stroke="${GOLD}" stroke-width="12" stroke-linecap="round"/>
  <rect x="368" y="380" width="64" height="150" rx="12" fill="none" stroke="${GREEN}" stroke-width="18"/>
  <circle cx="400" cy="556" r="44" fill="none" stroke="${GREEN}" stroke-width="18"/>
  <circle cx="640" cy="330" r="120" fill="none" stroke="${GOLD}" stroke-width="14"/>
  <circle cx="640" cy="330" r="78" fill="none" stroke="${GREEN}" stroke-width="10" stroke-dasharray="18 14"/>
`;

const cylinderHead = `
  <rect x="170" y="230" width="470" height="220" rx="26" fill="none" stroke="${GREEN}" stroke-width="22"/>
  <g fill="none" stroke="${GOLD}" stroke-width="14">
    <circle cx="260" cy="340" r="56"/><circle cx="405" cy="340" r="56"/><circle cx="550" cy="340" r="56"/>
  </g>
  <path d="M200 470 v70 M330 470 v70 M470 470 v70 M600 470 v70" stroke="${GREEN}" stroke-width="18" stroke-linecap="round"/>
  <rect x="670" y="230" width="90" height="220" rx="18" fill="none" stroke="${GREEN}" stroke-width="16"/>
`;

const crankshaft = `
  <path d="M140 340 h160 l60 -90 h140 l60 90 h160" fill="none" stroke="${GREEN}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="250" cy="340" r="64" fill="none" stroke="${GOLD}" stroke-width="16"/>
  <circle cx="470" cy="340" r="64" fill="none" stroke="${GOLD}" stroke-width="16"/>
  <circle cx="690" cy="340" r="64" fill="none" stroke="${GOLD}" stroke-width="16"/>
  <path d="M140 470 h640" stroke="${GREEN}" stroke-width="8" stroke-dasharray="24 18"/>
`;

const repairKit = `
  <rect x="220" y="180" width="360" height="330" rx="26" fill="none" stroke="${GREEN}" stroke-width="22"/>
  <g fill="none" stroke="${GOLD}" stroke-width="12">
    <circle cx="310" cy="270" r="44"/><circle cx="490" cy="270" r="44"/>
    <circle cx="310" cy="420" r="44"/><circle cx="490" cy="420" r="44"/>
  </g>
  <rect x="620" y="240" width="130" height="210" rx="18" fill="none" stroke="${GREEN}" stroke-width="16"/>
  <path d="M645 300 h80 M645 350 h80 M645 400 h80" stroke="${GOLD}" stroke-width="9" stroke-linecap="round"/>
`;

const genericPart = `
  <circle cx="400" cy="340" r="140" fill="none" stroke="${GREEN}" stroke-width="24"/>
  <circle cx="400" cy="340" r="70" fill="none" stroke="${GOLD}" stroke-width="14"/>
  <path d="M400 160 v-40 M400 520 v40 M220 340 h-40 M580 340 h40" stroke="${GREEN}" stroke-width="14" stroke-linecap="round"/>
  <rect x="600" y="270" width="140" height="140" rx="20" fill="none" stroke="${GREEN}" stroke-width="16"/>
`;

const productDefs = [
  ["placeholder-timing-kit.svg", timingKit, "JAC S5 2.0T Timing Kit", "Verified supplier photograph pending — placeholder"],
  ["placeholder-piston-kit.svg", pistonKit, "JAC S5 2.0T Piston Kit 1004011GD030", "Verified supplier photograph pending — placeholder"],
  ["placeholder-cylinder-head.svg", cylinderHead, "Chery Arrizo5 Cylinder Head E4G16-1003010", "Verified supplier photograph pending — placeholder"],
  ["placeholder-crankshaft.svg", crankshaft, "Chery A5 / MVM 530 Crankshaft 484J-1005011", "Verified supplier photograph pending — placeholder"],
  ["placeholder-engine-repair-kit.svg", repairKit, "Chery Arrizo5 1.5T E4T15B Engine Repair Kit", "Verified supplier photograph pending — placeholder"],
  ["placeholder-part.svg", genericPart, "Product image pending", "No verified photograph for this record yet"],
];

for (const [file, body, label, sub] of productDefs) {
  await writeFile(
    path.resolve("public/products", file),
    svg({ w: 800, h: 800, body, label, sub }),
  );
}
await writeFile(
  path.resolve("public/placeholders/product-placeholder.svg"),
  svg({ w: 800, h: 800, body: genericPart, label: "Product image pending", sub: "No verified photograph for this record yet" }),
);

/* ── Vehicle landing visuals (NOT part illustrations) ─────────────────────── */

const suvSilhouette = `
  <g fill="none" stroke="${GREEN}" stroke-width="20" stroke-linejoin="round">
    <path d="M170 470 q20 -110 130 -130 l150 -30 q90 -14 170 10 l120 36 q110 24 140 114"/>
    <path d="M170 470 h640"/>
    <path d="M330 330 l140 -26 q70 -12 130 6 l90 26"/>
  </g>
  <g fill="none" stroke="${GOLD}" stroke-width="14">
    <circle cx="320" cy="478" r="62"/><circle cx="660" cy="478" r="62"/>
    <circle cx="320" cy="478" r="26"/><circle cx="660" cy="478" r="26"/>
  </g>
  <path d="M120 560 h960" stroke="${GREEN}" stroke-width="6" stroke-dasharray="30 22" opacity="0.6"/>
`;

const pickupSilhouette = `
  <g fill="none" stroke="${GREEN}" stroke-width="20" stroke-linejoin="round">
    <path d="M150 470 q10 -80 90 -96 l110 -22 q60 -40 150 -44 l60 4 q70 6 96 62 l90 20 q110 26 110 136"/>
    <path d="M150 470 h700"/>
    <path d="M560 320 v150"/>
    <path d="M620 340 h180"/>
  </g>
  <g fill="none" stroke="${GOLD}" stroke-width="14">
    <circle cx="300" cy="478" r="62"/><circle cx="700" cy="478" r="62"/>
    <circle cx="300" cy="478" r="26"/><circle cx="700" cy="478" r="26"/>
  </g>
  <path d="M110 560 h980" stroke="${GREEN}" stroke-width="6" stroke-dasharray="30 22" opacity="0.6"/>
`;

function vehicleSvg(label, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750" role="img" aria-label="${label.replaceAll("&","&amp;")} vehicle landing visual — not an illustration of a specific spare part">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0f3327"/>
      <stop offset="1" stop-color="#19553f"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#sky)"/>
  <g opacity="0.14" stroke="${GOLD_SOFT}" stroke-width="2">
    <path d="M0 140 H1200 M0 260 H1200 M0 380 H1200"/>
  </g>
  <g opacity="0.9">${body}</g>
  <text x="70" y="640" font-family="Segoe UI, Arial, sans-serif" font-size="44" font-weight="800" fill="#f4efe4">${label.replaceAll("&","&amp;")}</text>
  <text x="70" y="686" font-family="Segoe UI, Arial, sans-serif" font-size="24" fill="${GOLD_SOFT}">Vehicle landing visual — not an illustration of a specific spare part</text>
  <rect x="70" y="70" width="330" height="46" rx="23" fill="${GOLD}" opacity="0.92"/>
  <text x="235" y="101" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="2" fill="#0f3327">PRODUCT INFO PENDING</text>
</svg>
`;
}

await writeFile(path.resolve("public/vehicles/jmc-vigus.svg"), vehicleSvg("JMC VIGUS", pickupSilhouette));
await writeFile(path.resolve("public/vehicles/jmc-jim-remax.svg"), vehicleSvg("JMC JIM REMAX", pickupSilhouette));
await writeFile(path.resolve("public/vehicles/hongqi-hs5.svg"), vehicleSvg("HONGQI HS5", suvSilhouette));
await writeFile(
  path.resolve("public/placeholders/vehicle-placeholder.svg"),
  vehicleSvg("Vehicle visual pending", suvSilhouette),
);

/* ── Category cover art ───────────────────────────────────────────────────── */

function categorySvg(title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500" role="img" aria-label="${title.replaceAll("&","&amp;")} category artwork">
  <defs>
    <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#144333"/>
      <stop offset="1" stop-color="#0f3327"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#cg)"/>
  <g opacity="0.12" stroke="${GOLD_SOFT}" stroke-width="2">
    <path d="M-100 500 L400 0 M50 500 L550 0 M200 500 L700 0 M350 500 L850 0"/>
  </g>
  <g transform="translate(400,230)" opacity="0.95">${body}</g>
  <text x="48" y="452" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="800" fill="#f4efe4">${title.replaceAll("&","&amp;")}</text>
</svg>
`;
}

const S = `fill="none" stroke="#e9c46c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"`;
const cats = [
  [
    "engine-components",
    "Engine Components",
    `<g ${S}><circle cx="-70" cy="0" r="70"/><circle cx="80" cy="0" r="70"/><path d="M-70 -70 v-40 M80 -70 v-40 M-70 70 v40 M80 70 v40"/></g>`,
  ],
  [
    "suspension-steering",
    "Suspension & Steering",
    `<g ${S}><path d="M-120 -60 v120"/><path d="M-120 0 h90 l60 70 h90"/><circle cx="140" cy="70" r="34"/><path d="M-60 -60 h60"/></g>`,
  ],
  [
    "brake-systems",
    "Brake Systems",
    `<g ${S}><circle cx="0" cy="0" r="90"/><circle cx="0" cy="0" r="40"/><path d="M0 -90 v-24 M0 90 v24 M-90 0 h-24 M90 0 h24"/><path d="M70 -70 l30 -30"/><rect x="60" y="-40" width="60" height="90" rx="14"/></g>`,
  ],
  [
    "electrical-components",
    "Electrical Components",
    `<g ${S}><path d="M-40 -110 L20 -20 h-50 L40 110"/><path d="M-130 -50 q40 40 0 80"/><path d="M130 -50 q-40 40 0 80"/></g>`,
  ],
  [
    "transmission",
    "Transmission",
    `<g ${S}><circle cx="-60" cy="0" r="60"/><circle cx="70" cy="30" r="44"/><path d="M-60 -60 v-30 M-60 60 v30 M-120 0 h-30 M0 30 h26"/></g>`,
  ],
  [
    "body-parts",
    "Body Parts",
    `<g ${S}><path d="M-140 40 q10 -80 90 -96 l110 -14 q70 -26 150 0 l60 30 q40 20 40 80"/><path d="M-140 40 h340"/><circle cx="-70" cy="70" r="34"/><circle cx="120" cy="70" r="34"/></g>`,
  ],
  [
    "filters-maintenance",
    "Filters & Maintenance",
    `<g ${S}><rect x="-80" y="-90" width="160" height="180" rx="20"/><path d="M-50 -50 h100 M-50 -10 h100 M-50 30 h100 M-50 70 h100"/></g>`,
  ],
  [
    "engine-repair-kits",
    "Engine Repair Kits",
    `<g ${S}><rect x="-110" y="-80" width="150" height="160" rx="18"/><circle cx="-60" cy="-30" r="26"/><circle cx="-60" cy="35" r="26"/><rect x="70" y="-40" width="80" height="120" rx="14"/><path d="M85 0 h50 M85 35 h50"/></g>`,
  ],
];

for (const [slug, title, body] of cats) {
  await writeFile(path.resolve("public/categories", `${slug}.svg`), categorySvg(title, body));
}

console.log("SVG assets generated.");
