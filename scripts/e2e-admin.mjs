#!/usr/bin/env node
/**
 * Phase 02A — administration route protection end-to-end checks.
 *
 * Runs against a production build (`npm run build && npm run start`).
 * With no Supabase credentials configured (this environment), the expected
 * behaviour is:
 *   - /admin and deep admin links redirect to /admin/login (middleware gate)
 *   - /admin/login renders the honest database-connection warning
 *   - the storefront keeps working (covered separately by scripts/e2e.mjs)
 *
 * Role-level access tests that require real Supabase Auth sessions are
 * documented in docs/phase-02/06-test-and-acceptance-report.md as
 * database-attached tests (supabase/tests/).
 */
import { chromium } from "playwright";

const BASE = process.env.QA_BASE ?? "http://localhost:3000";
const results = [];

function check(name, cond, detail = "") {
  results.push({ name, pass: !!cond, detail });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();

const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));

// ── 1. Unauthenticated /admin → login redirect ──────────────────────────────
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
check(
  "unauthenticated /admin redirects to login",
  page.url().includes("/admin/login"),
  page.url(),
);

// ── 2. Deep admin links are gated the same way ──────────────────────────────
const deepLinks = [
  "/admin/products",
  "/admin/orders",
  "/admin/inventory",
  "/admin/audit-logs",
  "/admin/staff",
  "/admin/settings",
  "/admin/buyers",
  "/admin/suppliers",
  "/admin/pricing",
  "/admin/reports",
];
let allGated = true;
let firstBad = "";
for (const link of deepLinks) {
  await page.goto(`${BASE}${link}`, { waitUntil: "domcontentloaded" });
  if (!page.url().includes("/admin/login")) {
    allGated = false;
    firstBad = `${link} → ${page.url()}`;
    break;
  }
}
check("all admin deep links redirect when unauthenticated", allGated, firstBad);

// ── 3. Login page renders with honest connection warning (no credentials) ───
await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
const hasWarning = await page
  .getByText("Administration is not connected to a database")
  .isVisible()
  .catch(() => false);
check("login shows database-connection warning when unconfigured", hasWarning);

const hasRegistration = await page
  .getByRole("button", { name: /create account|register/i })
  .isVisible()
  .catch(() => false);
check("no public registration control on login", !hasRegistration);

const hasPrefilledCreds = await page.evaluate(() => {
  const email = document.querySelector("#admin-email");
  const pass = document.querySelector("#admin-password");
  // Form is disabled when unconfigured; ensure nothing is pre-filled anyway
  return Boolean(
    (email && "value" in email && email.value) || (pass && "value" in pass && pass.value),
  );
});
check("no hardcoded/default credentials pre-filled", !hasPrefilledCreds);

// ── 4. Storefront still reachable and unstyled-by-admin (separation) ────────
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
const hasStorefrontHeader = await page
  .getByRole("navigation", { name: "Primary" })
  .isVisible()
  .catch(() => false);
check("storefront keeps its own header/navigation", hasStorefrontHeader);

await page.goto(`${BASE}/admin/login`, { waitUntil: "domcontentloaded" });
const loginHasCart = await page
  .getByRole("button", { name: /cart/i })
  .isVisible()
  .catch(() => false);
check("admin screens do not render storefront cart/chrome", !loginHasCart);

// ── 5. No uncaught page errors across admin screens ─────────────────────────
check("no uncaught page errors on admin screens", pageErrors.length === 0, pageErrors.join(" | "));

await browser.close();

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} admin checks passed`);
if (passed !== results.length) process.exitCode = 1;
