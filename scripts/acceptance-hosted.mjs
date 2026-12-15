#!/usr/bin/env node
/**
 * Phase 02A hosted acceptance — G06 (real auth lifecycle) + G07 (session
 * cookie inspection), executed against a production build whose Supabase
 * env points at the hosted project connected to Vercel.
 *
 * Preconditions:
 *   - .env.local with NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY (hosted)
 *   - `npm run build && npm run start` on :3000
 *   - synthetic identities from .secrets/acceptance.env (doc 09 B3)
 *
 * Evidence: PASS/FAIL/NOTE lines on stdout (tee to
 * docs/phase-02/evidence/hosted-auth-session-tests.log).
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const BASE = process.env.QA_BASE ?? "http://localhost:3000";

const secrets = Object.fromEntries(
  readFileSync(new URL("../.secrets/acceptance.env", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const EMAIL = secrets.SYNTHETIC_SUPERADMIN_EMAIL;
const PASSWORD = secrets.SYNTHETIC_SUPERADMIN_PASSWORD;
if (!EMAIL || !PASSWORD) {
  console.error("missing synthetic credentials in .secrets/acceptance.env");
  process.exit(2);
}

const results = [];
function check(name, cond, detail = "") {
  results.push({ name, pass: !!cond, detail });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}
function note(name, detail) {
  results.push({ name, pass: null, detail });
  console.log(`NOTE  ${name} — ${detail}`);
}

/** Join auth-token cookie chunks and base64url-decode the session JSON. */
function decodeSession(authCookies) {
  const sorted = [...authCookies].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const joined = sorted.map((c) => c.value).join("");
  if (joined.startsWith("base64-")) {
    return JSON.parse(Buffer.from(joined.slice(7), "base64url").toString("utf8"));
  }
  return JSON.parse(decodeURIComponent(joined));
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));

try {
  // ── G06.1/2 — unauthenticated gating ──────────────────────────────────────
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
  check(
    "G06.1 unauth /admin redirects to /admin/login with next",
    page.url().includes("/admin/login") && page.url().includes("next="),
    page.url(),
  );

  let allGated = true;
  let firstBad = "";
  for (const link of ["/admin/products", "/admin/orders", "/admin/audit-logs", "/admin/staff", "/admin/settings"]) {
    await page.goto(`${BASE}${link}`, { waitUntil: "domcontentloaded" });
    if (!page.url().includes("/admin/login")) {
      allGated = false;
      firstBad = `${link} → ${page.url()}`;
    }
  }
  check("G06.2 deep admin links gated (5/5)", allGated, firstBad || "5/5");

  // ── G06.3-5 — login surface (configured, no registration, no prefill) ────
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  check("G06.3 configured sign-in form rendered", await page.locator("#admin-email").isVisible());
  const bodyText = (await page.textContent("body")) ?? "";
  check("G06.4 no registration control on login", !/register|sign[\s-]up|create account/i.test(bodyText));
  check(
    "G06.5 no pre-filled credentials",
    (await page.inputValue("#admin-email")) === "" && (await page.inputValue("#admin-password")) === "",
  );

  /** Submit + assert BOTH the GoTrue network rejection and the friendly UI error. */
  async function expectLoginRejected(label) {
    const [resp] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/auth/v1/token") && r.request().method() === "POST",
        { timeout: 20000 },
      ),
      page.click('button[type="submit"]'),
    ]);
    const body = await resp.json().catch(() => ({}));
    const desc = String(body.error_description ?? body.error_code ?? body.error ?? JSON.stringify(body));
    const uiOk = await page
      .waitForFunction(
        () => {
          const el = document.querySelector('p[role="alert"]');
          return !!el && (el.textContent ?? "").includes("Invalid email or password.");
        },
        { timeout: 15000 },
      )
      .then(() => true)
      .catch(() => false);
    const uiText = (await page.textContent('p[role="alert"]').catch(() => "")) ?? "";
    check(`${label} rejected by GoTrue (400/invalid credentials)`, resp.status() === 400 && /invalid|credentials/i.test(desc), `http=${resp.status()} ${desc.slice(0, 120)}`);
    check(`${label} shows generic UI error`, uiOk, uiText.trim().slice(0, 120));
  }

  // ── G06.6 — invalid password → generic error ─────────────────────────────
  await page.fill("#admin-email", EMAIL);
  await page.fill("#admin-password", "definitely-wrong-pw-999");
  await expectLoginRejected("G06.6 invalid password");

  // ── G06.7 — unknown email → same generic error (no enumeration) ──────────
  await page.fill("#admin-email", "unknown-user@pluck-auto.test");
  await page.fill("#admin-password", "whatever-12345");
  await expectLoginRejected("G06.7 unknown email");

  // ── G06.8-10 — valid login → session + dashboard ─────────────────────────
  await page.fill("#admin-email", EMAIL);
  await page.fill("#admin-password", PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/admin/login"), { timeout: 30000 });
  await page.waitForLoadState("networkidle");
  check("G06.8 valid credentials → authenticated /admin", new URL(page.url()).pathname === "/admin", page.url());
  const title = await page.title();
  check("G06.9 SUPER_ADMIN dashboard renders", title.includes("Dashboard"), `title="${title}"`);
  check("G06.10 authenticated shell (sign-out control)", await page.locator('button[aria-label="Sign out"]').isVisible());

  // ── G07 — session cookie + storage inspection ────────────────────────────
  const cookies = await ctx.cookies();
  const authCookies = cookies.filter((c) => c.name.includes("auth-token"));
  check("G07.1 session cookie(s) present (auth-token)", authCookies.length > 0, authCookies.map((c) => c.name).join(", ") || "none");
  const flagStr = authCookies
    .map(
      (c) =>
        `${c.name}{httpOnly=${c.httpOnly},secure=${c.secure},sameSite=${c.sameSite},path=${c.path},` +
        `expires=${c.expires === -1 ? "session" : new Date(c.expires * 1000).toISOString()}}`,
    )
    .join(" ");
  note("G07.2 cookie flags observed", flagStr || "none");
  check(
    "G07.3 cookie path=/ and SameSite=Lax",
    authCookies.length > 0 && authCookies.every((c) => c.path === "/" && (c.sameSite ?? "").toLowerCase() === "lax"),
  );
  note(
    "G07.4 HttpOnly attribute",
    `${authCookies.every((c) => c.httpOnly)} — @supabase/ssr DEFAULT_COOKIE_OPTIONS sets httpOnly:false by design (browser storage flow); recorded as finding, see evidence`,
  );
  const lsKeys = await page.evaluate(() => Object.keys(window.localStorage));
  const ssKeys = await page.evaluate(() => Object.keys(window.sessionStorage));
  const tokenish = [...lsKeys, ...ssKeys].filter((k) => /token|auth|session|sb-/i.test(k));
  check("G07.5 no tokens in localStorage/sessionStorage", tokenish.length === 0, `ls=[${lsKeys.join(",")}] ss=[${ssKeys.join(",")}]`);

  const savedSessionCookies = authCookies.map((c) => ({ ...c }));

  // ── G06.11 — logout clears cookies ───────────────────────────────────────
  await page.click('button[aria-label="Sign out"]');
  await page.waitForURL((u) => u.pathname.startsWith("/admin/login"), { timeout: 15000 });
  await page.waitForTimeout(300);
  const remaining = (await ctx.cookies()).filter((c) => c.name.includes("auth-token") && c.value.length > 0);
  check("G06.11 logout clears session cookies", remaining.length === 0, `${remaining.length} auth cookie(s) remain`);

  // ── G06.12 — session reuse after logout ──────────────────────────────────
  // (a) immediate replay of the pre-logout cookies: Supabase access tokens are
  //     stateless JWTs — record the honest platform behaviour.
  await ctx.addCookies(savedSessionCookies);
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
  const reuseUrl = page.url();
  const reuseBlocked = reuseUrl.includes("/admin/login");
  check("G06.12a session reuse after logout rejected", reuseBlocked, reuseUrl);
  if (!reuseBlocked) {
    note(
      "G06.12a-observation",
      "unexpired access token replay accepted within its JWT lifetime — Supabase stateless-access-token model; refresh path is revoked (tested next)",
    );
  }

  // (b) expired-session replay: same (already revoked) payload with expires_at
  //     in the past → client must attempt refresh → revoked → redirect.
  const tampered = decodeSession(savedSessionCookies);
  tampered.expires_at = Math.floor(Date.now() / 1000) - 60;
  const encoded = "base64-" + Buffer.from(JSON.stringify(tampered), "utf8").toString("base64url");
  if (encodeURIComponent(encoded).length > 3180) {
    note("G06.13 expired-session test", "payload exceeds single-cookie chunk size — skipped");
  } else {
    await ctx.clearCookies();
    await ctx.addCookies([
      {
        name: savedSessionCookies[0].name,
        value: encoded,
        domain: "localhost",
        path: "/",
        httpOnly: false,
        secure: false,
        sameSite: "Lax",
      },
    ]);
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    // server-side refresh attempt hits the revoked refresh token → unauthenticated
    await page.waitForURL((u) => u.pathname.includes("/admin/login"), { timeout: 30000 }).catch(() => {});
    check(
      "G06.13 expired session → redirect to login (revoked refresh rejected)",
      page.url().includes("/admin/login"),
      page.url(),
    );
  }

  // ── hygiene ───────────────────────────────────────────────────────────────
  check("no uncaught page errors", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
} finally {
  await browser.close();
}

const passed = results.filter((r) => r.pass === true).length;
const failed = results.filter((r) => r.pass === false).length;
const notes = results.filter((r) => r.pass === null).length;
console.log(`\nSUMMARY  pass=${passed} fail=${failed} note=${notes}`);
process.exit(failed > 0 ? 1 : 0);
