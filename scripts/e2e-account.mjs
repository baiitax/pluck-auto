#!/usr/bin/env node
/**
 * Phase 02B — buyer account & verification workflow end-to-end checks.
 *
 * Runs against a production build with Supabase configured (real identities on
 * the authorized hosted project — the doc 12 §16 "browser/workflow tests with
 * real identities" acceptance item):
 *
 *   1. Navbar exposes Log in / Sign up (desktop + mobile drawer)
 *   2. Middleware gates /account → /account/login
 *   3. Real sign-up creates a pending buyer profile
 *   4. Pending buyer checkout is refused (403 buyer_not_verified)
 *   5. Sign-out / sign-in round-trip preserves the session
 *   6. SUPER_ADMIN approves via the /admin/buyers queue (server action)
 *   7. Buyer sees the verified badge; attributed checkout persists
 *
 * Credentials come from .secrets/acceptance.env at runtime and are never
 * printed. Created rows are reported by identifier for post-run cleanup
 * (scripts never touch the database directly).
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const BASE = process.env.QA_BASE ?? "http://localhost:3000";
const results = [];

function check(name, cond, detail = "") {
  results.push({ name, pass: !!cond, detail });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

function loadEnv(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0 && !line.startsWith("#")) out[line.slice(0, i)] = line.slice(i + 1);
  }
  return out;
}

const secrets = loadEnv(".secrets/acceptance.env");
const ADMIN_EMAIL = secrets.SYNTHETIC_SUPERADMIN_EMAIL;
const ADMIN_PASSWORD = secrets.SYNTHETIC_SUPERADMIN_PASSWORD;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("FAIL  .secrets/acceptance.env missing SUPER_ADMIN credentials");
  process.exit(1);
}

const ts = Date.now();
const buyerEmail = `b2b-e2e-${ts}@test.local`;
const buyerPassword = "E2e-B2b-Pw-2026!";

const customer = {
  fullName: "E2E Buyer",
  phone: "08031234567",
  email: buyerEmail,
  address: "1 E2E Test Street, Lagos",
  state: "Lagos",
  city: "Ikeja",
  deliveryOption: "pickup",
  paymentMethod: "confirm_first",
  notes: "phase-02b e2e",
};

async function checkoutRequest(page) {
  const res = await page.request.post(`${BASE}/api/checkout`, {
    data: {
      customer,
      items: [{ productId: "seed-jac-s5-piston-kit", quantity: 1 }],
      ownerKey: crypto.randomUUID(),
    },
  });
  return { status: res.status(), body: await res.json().catch(() => ({})) };
}

const browser = await chromium.launch({ headless: true });
const pageErrors = [];
let createdOrderNumber = null;

try {
  // ── 1. Navbar links (desktop) ────────────────────────────────────────────
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`buyer:${e.message}`));

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  check(
    "navbar shows Log in link",
    await page.getByRole("link", { name: "Log in", exact: true }).isVisible().catch(() => false),
  );
  check(
    "navbar shows Sign up link",
    await page.getByRole("link", { name: "Sign up", exact: true }).isVisible().catch(() => false),
  );

  // mobile drawer carries the same links
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mpage = await mobile.newPage();
  mpage.on("pageerror", (e) => pageErrors.push(`mobile:${e.message}`));
  await mpage.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await mpage.getByRole("button", { name: "Open menu" }).click();
  const drawerLogin = await mpage
    .getByRole("link", { name: "Log in", exact: true })
    .isVisible()
    .catch(() => false);
  const drawerSignup = await mpage
    .getByRole("link", { name: "Sign up", exact: true })
    .isVisible()
    .catch(() => false);
  check("mobile drawer shows Log in / Sign up", drawerLogin && drawerSignup);
  await mobile.close();

  // ── 2. Middleware gate ───────────────────────────────────────────────────
  await page.goto(`${BASE}/account`, { waitUntil: "networkidle" });
  check(
    "unauthenticated /account redirects to /account/login",
    page.url().includes("/account/login"),
    page.url(),
  );

  // ── 3. Real sign-up → pending buyer ─────────────────────────────────────
  await page.goto(`${BASE}/account/signup`, { waitUntil: "networkidle" });
  check(
    "signup form renders business fields",
    (await page.getByLabel("Company name").isVisible().catch(() => false)) &&
      (await page.getByLabel("RC number").isVisible().catch(() => false)),
  );

  await page.getByLabel("Full name").fill("E2E Buyer");
  await page.getByLabel("Phone").fill(customer.phone);
  await page.getByLabel("Work email").fill(buyerEmail);
  await page.getByLabel("Password").fill(buyerPassword);
  await page.getByLabel("Company name").fill("E2E Trading Ltd");
  await page.getByLabel("RC number").fill("RC-E2E-001");
  await page.getByLabel("Business address").fill("1 E2E Test Street, Lagos");
  await page.getByRole("button", { name: /Create business account/ }).click();
  await page.waitForURL((u) => u.pathname === "/account", { timeout: 30000 });
  const pendingSeen = await page
    .getByText("Verification in progress")
    .isVisible()
    .catch(() => false);
  check("sign-up lands on /account with pending status", pendingSeen);

  // ── 4. Pending buyer refused commercial ordering ────────────────────────
  const pendingCheckout = await checkoutRequest(page);
  check(
    "pending buyer checkout refused with 403 buyer_not_verified",
    pendingCheckout.status === 403 && pendingCheckout.body.code === "buyer_not_verified",
    `status=${pendingCheckout.status} code=${pendingCheckout.body.code ?? "n/a"}`,
  );

  // ── 5. Sign out → sign back in ──────────────────────────────────────────
  await page.getByRole("button", { name: /Sign out/ }).click();
  await page.waitForURL((u) => u.pathname === "/", { timeout: 20000 });
  await page.goto(`${BASE}/account/login`, { waitUntil: "networkidle" });
  await page.getByLabel("Email address").fill(buyerEmail);
  await page.getByLabel("Password").fill(buyerPassword);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await page.waitForURL((u) => u.pathname === "/account", { timeout: 30000 });
  check(
    "buyer signs back in and still sees pending status",
    await page.getByText("Verification in progress").isVisible().catch(() => false),
  );

  // ── 6. SUPER_ADMIN approves via the queue ───────────────────────────────
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const adminPage = await adminCtx.newPage();
  adminPage.on("pageerror", (e) => pageErrors.push(`admin:${e.message}`));

  await adminPage.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await adminPage.locator('input[type="email"]').fill(ADMIN_EMAIL);
  await adminPage.locator('input[type="password"]').fill(ADMIN_PASSWORD);
  await adminPage.locator('button[type="submit"]').click();
  await adminPage.waitForURL(
    (u) => u.pathname.startsWith("/admin") && !u.pathname.includes("/admin/login"),
    { timeout: 30000 },
  );
  check("SUPER_ADMIN signs in to the admin panel", true, adminPage.url());

  await adminPage.goto(`${BASE}/admin/buyers`, { waitUntil: "networkidle" });
  const row = adminPage.locator("tr", { hasText: buyerEmail });
  check(
    "buyers queue lists the pending applicant",
    await row.first().isVisible().catch(() => false),
    buyerEmail,
  );
  await row.first().getByRole("button", { name: "Approve" }).click();
  await row
    .first()
    .getByText("No action needed")
    .waitFor({ timeout: 20000 })
    .catch(() => {});
  const approved = await row
    .first()
    .getByText("verified", { exact: true })
    .isVisible()
    .catch(() => false);
  check("admin approval flips the row to verified", approved);
  await adminCtx.close();

  // ── 7. Buyer is verified and can order ──────────────────────────────────
  await page.goto(`${BASE}/account`, { waitUntil: "networkidle" });
  check(
    "buyer sees the verified status card",
    await page.getByText("Verified business account").isVisible().catch(() => false),
  );
  const verifiedCheckout = await checkoutRequest(page);
  createdOrderNumber = verifiedCheckout.body.orderNumber ?? null;
  check(
    "verified buyer checkout persists (attributed, owner-keyed)",
    verifiedCheckout.status === 200 &&
      verifiedCheckout.body.ok === true &&
      verifiedCheckout.body.persisted === "supabase",
    `order=${createdOrderNumber} status=${verifiedCheckout.status} persisted=${verifiedCheckout.body.persisted ?? "n/a"}`,
  );

  // ── 8. No uncaught page errors ──────────────────────────────────────────
  check("no uncaught page errors", pageErrors.length === 0, pageErrors.join(" | "));
} catch (err) {
  check("workflow completed without thrown error", false, String(err && err.message ? err.message : err));
} finally {
  await browser.close();
}

console.log("");
if (createdOrderNumber) console.log(`CLEANUP-ORDER=${createdOrderNumber}`);
console.log(`CLEANUP-BUYER=${buyerEmail}`);
const failed = results.filter((r) => !r.pass);
console.log(`${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) process.exitCode = 1;
