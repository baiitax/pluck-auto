#!/usr/bin/env node
/** End-to-end interaction tests for the Phase 01 storefront. */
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

// ── 1. Hero search → suggestion → product page ──────────────────────────────
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.fill('input[aria-label="Search products"]', "1004011GD030");
await page.waitForTimeout(500);
const hasSuggestion = await page.getByText("JAC S5 2.0T Piston Kit", { exact: false }).first().isVisible().catch(() => false);
check("hero search shows part-number suggestion", hasSuggestion);
await page.keyboard.press("Escape");
await page.fill('input[aria-label="Search products"]', "");
await page.waitForTimeout(200);

// ── 2. Vehicle selector flow ────────────────────────────────────────────────
await page.getByRole("button", { name: "CHERY", exact: false }).first().click();
await page.getByRole("button", { name: "Arrizo 5", exact: false }).first().click();
await page.getByRole("button", { name: "Show Matching Parts" }).click();
await page.waitForURL(/\/vehicles\?/, { timeout: 8000 });
const resultCards = await page.locator("article").count();
check("vehicle selector returns results", page.url().includes("make=chery") && resultCards > 0, `${resultCards} cards`);

// ── 3. Product add-to-cart (unverified price → quote flow) ──────────────────
await page.goto(`${BASE}/product/jac-s5-20t-piston-kit-1004011gd030`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Add to cart — price pending" }).click();
await page.waitForTimeout(600);
const drawerVisible = await page.getByRole("dialog", { name: "Shopping cart" }).isVisible().catch(() => false);
check("cart drawer opens after add", drawerVisible);
const blockedNotice = await page.getByText(/need availability & price confirmation/).isVisible().catch(() => false);
check("drawer flags price confirmation needed", blockedNotice);

// ── 4. Cart page persists + quantity control ────────────────────────────────
await page.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
const cartLine = await page.getByText("JAC S5 2.0T Piston Kit", { exact: false }).first().isVisible().catch(() => false);
check("cart page shows added line", cartLine);
await page.getByLabel("Increase quantity").first().click();
await page.waitForTimeout(300);
const qty = await page.locator("text=2").first().isVisible().catch(() => false);
check("quantity increments", qty);
await page.reload({ waitUntil: "networkidle" });
const persisted = await page.getByText("JAC S5 2.0T Piston Kit", { exact: false }).first().isVisible().catch(() => false);
check("cart persists across reload", persisted);

// ── 5. Checkout submission → reference (no payment simulated) ───────────────
await page.goto(`${BASE}/checkout`, { waitUntil: "networkidle" });
await page.fill("#fullName", "Chinedu Okafor");
await page.fill("#phone", "08031234567");
await page.fill("#email", "chinedu@example.com");
await page.fill("#address", "14 Admiralty Way, Lekki Phase 1");
await page.selectOption("#state", "Lagos");
await page.fill("#city", "Lekki");
await page.getByRole("button", { name: "Place order" }).click();
await page.waitForTimeout(1500);
const refText = await page.getByText(/Reference: PLK-/).isVisible().catch(() => false);
const quoteNote = await page.getByText(/No payment was processed/).isVisible().catch(() => false);
check("checkout returns order reference", refText);
check("checkout states no payment processed", quoteNote);
const cartAfter = await page.evaluate(() => localStorage.getItem("pluck-cart-v1"));
check("cart cleared after order", cartAfter === "[]" || cartAfter === null, String(cartAfter));

// ── 6. Shop filters via URL ─────────────────────────────────────────────────
await page.goto(`${BASE}/shop`, { waitUntil: "networkidle" });
const beforeCount = await page.locator("article").count();
await page.getByRole("checkbox", { name: /CHERY/ }).first().click();
await page.waitForURL(/category|make=/, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(700);
const afterCount = await page.locator("article").count();
check("make filter narrows results", afterCount > 0 && afterCount <= beforeCount, `${beforeCount} → ${afterCount}`);

// ── 7. Part-number search on shop ───────────────────────────────────────────
await page.goto(`${BASE}/shop?q=E4G16-1003010`, { waitUntil: "networkidle" });
const searchHit = await page.getByText("Chery Arrizo5 Cylinder Head", { exact: false }).first().isVisible().catch(() => false);
check("part-number search finds product", searchHit);
await page.goto(`${BASE}/shop?q=zzzznotfound`, { waitUntil: "networkidle" });
const emptyState = await page.getByText(/No matching records/).isVisible().catch(() => false);
check("honest empty state for unknown query", emptyState);

// ── 8. Compatibility request form ───────────────────────────────────────────
await page.goto(`${BASE}/contact#verification`, { waitUntil: "networkidle" });
await page.selectOption("#cr-make", "CHERY");
await page.fill("#cr-model", "Tiggo 7");
await page.fill("#cr-part", "Front brake pads");
await page.fill("#cr-name", "Amaka Nwosu");
await page.fill("#cr-phone", "08122334455");
await page.getByRole("button", { name: "Submit verification request" }).click();
await page.waitForTimeout(1200);
const reqDone = await page.getByText("Request submitted").first().isVisible().catch(() => false);
check("compatibility request submits", reqDone);

// ── 9. Cart drawer empty state ──────────────────────────────────────────────
await page.goto(`${BASE}/shop`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Open cart/ }).click();
await page.waitForTimeout(400);
const emptyCart = await page.getByText("Your cart is empty").isVisible().catch(() => false);
check("empty-cart experience renders", emptyCart);

// ── 10. No page errors during the whole run ─────────────────────────────────
check("no uncaught page errors", pageErrors.length === 0, pageErrors.join(" | ").slice(0, 200));

await browser.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exitCode = 1;
