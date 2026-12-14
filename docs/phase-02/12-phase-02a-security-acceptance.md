# 12 — Phase 02A Security Acceptance (Phase 02A.4)

**Date:** 2026-12-14 · **Branch:** `feature/phase-02-admin-foundation` · **Commits:** implementation `0f01071`, docs `4ac7cb6`, corrections/tests `3493c00` (+ this docs commit) · **Assessor basis:** 20 independent gates G01–G20.

## Decision: **BLOCKED**

Phase 02A cannot be ACCEPTED: the mandated **hosted staging environment could not be created** (Supabase free-plan 2-project limit — stop condition, reported without improvising: no existing project touched, no upgrade purchased, call not repeated). All hosted-dependent gates are honestly BLOCKED. Local-harness validation completed with a full red→green evidence chain and is recorded as **local evidence only** — it does not substitute for hosted acceptance. **Phase 02B must not begin until this acceptance is resolved to ACCEPTED.**

## Gate table (G01–G20)

| Gate | Description | Status | Basis |
| --- | --- | --- | --- |
| G01 | Hosted staging project identity (ref, region, API URL) | **BLOCKED** | `create_project` → 400 plan-limit (doc 07 §2) |
| G02 | Migration chain applied on hosted + migration history verified | **BLOCKED** (hosted) / local PASS | local: 0001–0006 apply clean (`migration-apply.log`); hosted history not executed |
| G03 | Schema & seed verification | **BLOCKED** (hosted) / local PASS | local: 12/12 checks (`schema-verification.txt`) |
| G04 | Hosted REST API health + anon key usable | **BLOCKED** | no hosted project |
| G05 | SUPER_ADMIN bootstrap executed (synthetic identity) | **BLOCKED** | no GoTrue (doc 09 B3) |
| G06 | Real auth tests: valid/invalid/unknown login, unauth redirect, expiry, logout, session-reuse rejected | **BLOCKED** (hosted) / local partial | local: redirect + login-surface e2e 8/8; token/cookie lifecycle not executed (doc 09 B4) |
| G07 | Session cookie inspection (flags, no tokens in localStorage) | **BLOCKED** | needs real session (doc 09 B5) |
| G08 | No public staff registration; no default credentials | **PASS** (local, DB-enforced) | e2e-admin 8/8 + zero client write grants on staff tables (`schema-verification.txt` #10) |
| G09 | Comprehensive RLS regression, distinct identities | **PASS** (LOCAL) / hosted REST-with-JWT **BLOCKED** | 86/86 suite (`rls-final-green.log`); hosted request shaping unverified |
| G10 | Audit immutability incl. trigger bypass + superuser trust boundary | **PASS** (LOCAL) | T13.1–13.11 incl. owner-level T13.11 |
| G11 | Order/quote isolation; pre-confirmation injection not bypassable | **PASS** (LOCAL) with residual **SEC-02A-003** | T14.1–14.16; closed-order injection red→green (0006) |
| G12 | Supplier/inventory confidentiality | **PASS** (LOCAL) | T15.1–15.10 |
| G13 | SECURITY DEFINER attack testing (NULL/malformed/substitution) | **PASS** (LOCAL) | T16.1–16.9 |
| G14 | Permission-matrix attacks at route + DB level | **PASS** (LOCAL) | T17.1–17.9 + e2e-admin route redirects |
| G15 | Matrix parity TS ↔ SQL (source of truth `permissions.ts`) | **PASS** | unit parity both directions; 9 roles × 17 keys = 69 grants |
| G16 | Storefront regression 16/16 | **PASS** | `scripts/e2e.mjs` |
| G17 | Admin e2e 8/8 | **PASS** | `scripts/e2e-admin.mjs` |
| G18 | Static: lint 0/0, tsc 0, unit 29/29, build 33/33 routes | **PASS** | `evidence/static-regression.txt` |
| G19 | Visual QA (desktop+mobile, overflow, console errors) | **PASS** | "No problems detected" |
| G20 | Hosted end-to-end: real identities through GoTrue → REST → RLS | **BLOCKED** | requires G01–G07 |

**Tally:** PASS 11 · BLOCKED 9 (all hosted-dependent) · no gate forced to ACCEPTED.

## Findings carried into the decision

See doc 11 (SEC-02A-001…007). Fixed: 001, 002, 004, 005, 006, 007. Open: **003 (MEDIUM, Phase 02B)**. All red→green transitions are evidenced in `docs/phase-02/evidence/`.

## Unblock path (in order)

1. **User decision required:** free one Supabase free-plan slot — pause/delete `supabase-cobalt-park` or `dawakin-kudu-ems`, **or** upgrade the plan. (No existing project may be touched without that explicit answer; the earlier question was skipped.)
2. Re-run `create_project(pluck-auto-staging)` → record identity (G01).
3. Apply chain 0001–0006 with backup snapshot (doc 08 §4) → G02/G03 hosted.
4. Execute doc 09 §1 B3–B6 (synthetic SUPER_ADMIN, auth/cookie/session tests) → G04–G07.
5. Re-run the suite equivalents against hosted REST-with-JWT → G09 hosted portion, G20.
6. Re-issue this acceptance; **only an ACCEPTED result authorizes Phase 02B.**
