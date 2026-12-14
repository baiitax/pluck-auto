#!/usr/bin/env node
/**
 * Phase 02A.3 — local RLS/security validation runner.
 *
 * Boots a REAL PostgreSQL server (embedded-postgres binaries, installed
 * test-only via `npm install --no-save embedded-postgres`), applies the
 * Supabase shim + migrations 0001→0006 with an evidence-capturing
 * red → red → green sequence:
 *
 *   Phase A: shim + 0001–0003 + 0004 (functional corrections)
 *            → suite must FAIL at T13.5 (finding SEC-02A-001)
 *   Phase B: + 0005 (audit read)   → suite must FAIL at T14.15 (finding SEC-02A-002)
 *   Phase C: + 0006 (order guard)  → suite must PASS completely
 *            + schema verification + seed/product-id stability checks
 *
 * Evidence is written to docs/phase-02/evidence/. Exit code 0 only when the
 * whole sequence behaves exactly as expected.
 *
 * This harness does NOT replace hosted-Supabase validation (see
 * docs/phase-02/12-phase-02a-security-acceptance.md for blocked gates).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, ".rls-pgdata");
const PORT = Number(process.env.RLS_PG_PORT ?? 55432);
const DB = "pluck_rls";
const USER = "postgres";
const PASSWORD = "local-rls-harness-only"; // throwaway local cluster, not a project secret
const EVIDENCE = path.join(ROOT, "docs/phase-02/evidence");
const MIG = (n) => path.join(ROOT, "supabase/migrations", n);

const logLines = [];
function log(msg) {
  console.log(msg);
  logLines.push(msg);
}

function psql(args, { expectFail = false } = {}) {
  const env = {
    ...process.env,
    PGHOST: "127.0.0.1",
    PGPORT: String(PORT),
    PGUSER: USER,
    PGDATABASE: DB,
    PGPASSWORD: PASSWORD,
  };
  const res = spawnSync("psql", ["-v", "ON_ERROR_STOP=1", "-q", ...args], {
    env,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const out = `${res.stdout ?? ""}${res.stderr ?? ""}`;
  return { code: res.status, out };
}

function applyFile(file, label) {
  const t0 = Date.now();
  const { code, out } = psql(["-f", file]);
  const ms = Date.now() - t0;
  log(`── ${label}: ${code === 0 ? "APPLIED" : "ERROR"} (${ms}ms)`);
  if (out.trim()) log(out.trim());
  if (code !== 0) {
    throw new Error(`migration/apply failed: ${label}`);
  }
  return out;
}

function runSuite(label) {
  const file = path.join(ROOT, "supabase/tests/phase-02a-rls-test.sql");
  const { code, out } = psql(["-f", file]);
  const passIds = [...out.matchAll(/NOTICE:\s+PASS\s+([A-Z0-9.]+)/g)].map((m) => m[1]);
  const failMatch = out.match(/ERROR:\s+FAIL\s+([A-Z0-9.]+)/);
  const allPassed = /ALL RLS SUITE TESTS PASSED/.test(out);
  return { label, code, out, passIds, failId: failMatch?.[1] ?? null, allPassed };
}

function verify(label) {
  const file = path.join(ROOT, "supabase/tests/02-schema-verification.sql");
  const { code, out } = psql(["-f", file]);
  const ok = code === 0 && /SCHEMA VERIFICATION PASSED/.test(out);
  log(`── ${label}: ${ok ? "PASSED" : "FAILED"}`);
  if (out.trim()) log(out.trim());
  return { ok, out, code };
}

function snapshotProductIds() {
  const { out } = psql([
    "-t",
    "-A",
    "-c",
    "select id::text || '|' || slug from products order by slug",
  ]);
  return out.trim();
}

async function main() {
  mkdirSync(EVIDENCE, { recursive: true });
  rmSync(DATA_DIR, { recursive: true, force: true });

  log(`Phase 02A.3 local RLS validation — ${new Date().toISOString()}`);
  log(`PostgreSQL data dir: ${DATA_DIR} (throwaway)`);
  log("");

  // ── Boot ──────────────────────────────────────────────────────────────────
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: USER,
    password: PASSWORD,
    port: PORT,
    persistent: false,
  });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase(DB);
  log("── embedded PostgreSQL started");

  try {
    // ── Phase A: shim + 0001–0003 → expect red at T13.5 ─────────────────────
    log("\n=== PHASE A: shim + migrations 0001–0003 ===");
    applyFile(path.join(ROOT, "supabase/tests/00-local-supabase-shim.sql"), "local shim");
    applyFile(MIG("0001_initial_schema.sql"), "0001_initial_schema");
    applyFile(MIG("0002_seed_catalogue.sql"), "0002_seed_catalogue");
    applyFile(MIG("0003_admin_security_foundation.sql"), "0003_admin_security_foundation");
    applyFile(MIG("0004_has_staff_permission_anon_execute.sql"), "0004_has_staff_permission_anon_execute (functional: anon catalogue/checkout)");

    const idsAfterSeed = snapshotProductIds();
    log(`── seed snapshot: ${idsAfterSeed.split("\n").length} products`);

    const red1 = runSuite("RLS suite @0003");
    log(`── suite result: exit=${red1.code} failId=${red1.failId} passes=${red1.passIds.length}`);
    log(red1.out.trim());
    writeFileSync(
      path.join(EVIDENCE, "rls-red1-audit-read.log"),
      `# Red state 1 — migrations 0001–0003 + 0004 functional correction (before 0005)\n# Expected: FAIL at T13.5 (authorised auditor cannot read audit trail)\n# exit=${red1.code} failId=${red1.failId} passes=${red1.passIds.length}\n\n${red1.out}`,
      "utf8",
    );
    if (red1.failId !== "T13.5") {
      throw new Error(`expected red-1 failure at T13.5, got ${red1.failId ?? "none (suite passed?)"}`);
    }
    log("✔ red-1 observed exactly as expected (SEC-02A-001)");

    // ── Phase B: +0005 (audit read) → expect red at T14.15 ─────────────────
    log("\n=== PHASE B: + migration 0005 (audit read policy) ===");
    applyFile(MIG("0005_audit_log_read_policy.sql"), "0005_audit_log_read_policy");
    const red2 = runSuite("RLS suite @0005");
    log(`── suite result: exit=${red2.code} failId=${red2.failId} passes=${red2.passIds.length}`);
    log(red2.out.trim());
    writeFileSync(
      path.join(EVIDENCE, "rls-red2-order-guard.log"),
      `# Red state 2 — migrations 0001–0005 (before 0006)\n# Expected: FAIL at T14.15 (order-item injection into closed orders)\n# exit=${red2.code} failId=${red2.failId} passes=${red2.passIds.length}\n\n${red2.out}`,
      "utf8",
    );
    if (red2.failId !== "T14.15") {
      throw new Error(`expected red-2 failure at T14.15, got ${red2.failId ?? "none"}`);
    }
    log("✔ red-2 observed exactly as expected (SEC-02A-002)");

    // ── Phase C: +0006 → full green + verification ──────────────────────────
    log("\n=== PHASE C: + migration 0006 (order guard + grants) ===");
    applyFile(MIG("0006_order_items_guard_and_grants.sql"), "0006_order_items_guard_and_grants");

    const green = runSuite("RLS suite @0006");
    log(`── suite result: exit=${green.code} passes=${green.passIds.length} allPassed=${green.allPassed}`);
    log(green.out.trim());
    writeFileSync(
      path.join(EVIDENCE, "rls-final-green.log"),
      `# Final state — migrations 0001–0006\n# exit=${green.code} passes=${green.passIds.length} allPassed=${green.allPassed}\n\n${green.out}`,
      "utf8",
    );
    if (!green.allPassed || green.code !== 0 || green.failId) {
      throw new Error(`final suite not green (failId=${green.failId})`);
    }

    const verification = verify("schema verification");
    writeFileSync(
      path.join(EVIDENCE, "schema-verification.txt"),
      `# Schema verification after 0001–0006\n# exit=${verification.code}\n\n${verification.out}`,
      "utf8",
    );
    if (!verification.ok) {
      throw new Error("schema verification failed");
    }

    // seed integrity: product ids/slugs unchanged across corrective migrations
    const idsFinal = snapshotProductIds();
    if (idsFinal !== idsAfterSeed) {
      writeFileSync(path.join(EVIDENCE, "seed-stability.log"), `BEFORE:\n${idsAfterSeed}\n\nAFTER:\n${idsFinal}`, "utf8");
      throw new Error("product ids/slugs changed across corrective migrations");
    }
    writeFileSync(
      path.join(EVIDENCE, "seed-stability.log"),
      `# Product id/slug snapshot identical after 0005 and 0006\n${idsFinal}\n`,
      "utf8",
    );
    log("✔ seed product ids/slugs stable across corrective migrations");

    const summary = {
      executedAt: new Date().toISOString(),
      postgres: "embedded real PostgreSQL 19.0 (@embedded-postgres/linux-x64 19.0.0-beta.20); psql 17 client",
      phases: {
        red1: { expected: "FAIL T13.5", actual: red1.failId, passes: red1.passIds.length },
        red2: { expected: "FAIL T14.15", actual: red2.failId, passes: red2.passIds.length },
        green: { expected: "ALL PASS", passes: green.passIds.length, allPassed: green.allPassed },
        schemaVerification: verification.ok,
        seedStable: idsFinal === idsAfterSeed,
      },
      totalSuitePassesFinal: green.passIds.length,
      result: "PASS",
    };
    writeFileSync(path.join(EVIDENCE, "rls-local-summary.json"), JSON.stringify(summary, null, 2), "utf8");
    writeFileSync(path.join(EVIDENCE, "migration-apply.log"), logLines.join("\n"), "utf8");
    log("\nALL PHASES BEHAVED AS EXPECTED — evidence written to docs/phase-02/evidence/");
  } finally {
    try { await pg.stop(); } catch (e) { console.error("stop() failed:", String(e)); }
  }
}

main().catch((err) => {
  console.error("RUNNER FAILED:", err && err.stack ? err.stack : String(err));
  try {
    mkdirSync(EVIDENCE, { recursive: true });
    writeFileSync(path.join(EVIDENCE, "runner-failure.log"), `${logLines.join("\n")}\n\nFAILURE: ${err?.stack ?? String(err)}\n`, "utf8");
  } catch { /* best effort */ }
  process.exit(1);
});
