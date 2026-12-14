# 11 — Independent Security Findings (Phase 02A.3–02A.4)

**Method:** findings were produced by executing the RLS/security suite and migration chain against a real PostgreSQL instance (local harness), independently of the implementation commit `0f01071`, then re-verified after each corrective migration (red→green chain, doc 10 §1). Severity: CRITICAL > HIGH > MEDIUM > LOW > INFORMATIONAL. No finding was suppressed or downgraded to force acceptance.

| ID | Severity | Finding | Status | Corrective | Evidence |
| --- | --- | --- | --- | --- | --- |
| SEC-02A-001 | **MEDIUM** | `audit_logs` had zero client `SELECT` policies: an authorised AUDITOR (`audit.read`) could not read the audit trail — auditability broken while immutability held. | **FIXED** (forward-only) | `0005_audit_log_read_policy.sql` (`audit_logs_staff_read`) | red: `rls-red1-audit-read.log` (FAIL T13.5); green: `rls-final-green.log` (T13.5 PASS) |
| SEC-02A-002 | **MEDIUM** | `order_items_insert WITH CHECK (true)` allowed any client to append items to **any** order, including orders in commercial states (`confirmed`/`paid`/`shipped`/`delivered`/`cancelled`) — commercial-state integrity not enforced at the database. | **FIXED** (forward-only) | `0006_order_items_guard_and_grants.sql` (`order_parent_is_open()` state guard; anon EXECUTE for checkout) | red: `rls-red2-order-guard.log` (FAIL T14.15); green: T14.15 PASS, T14.16 checkout continuity PASS |
| SEC-02A-003 | **MEDIUM** (residual) | Order-item injection into **another customer's open order** is still possible: guest orders have no ownership marker, so only state-gating is enforceable today. | **OPEN — deferred to Phase 02B** (architecture: order ownership/session binding; explicitly out of 02A scope) | none in 02A (documented, not silently closed) | doc 10 §4.1; suite T14 notes |
| SEC-02A-004 | **HIGH** (operational) | `0002_seed_catalogue.sql` assigned `text` → `text[]` without casts — the migration would fail on **any** PostgreSQL on first application (it had never been executed anywhere). | **FIXED pre-first-application** (in-place, documented exception: a forward-only correction after a failing base is impossible; no seeded value changed; `seed.sql` mirrored; id/slug snapshot stable) | explicit `::text[]` casts in 0002 | `migration-apply.log` (0002 APPLIED), `seed-stability.log`, seed-integrity tests 29/29 |
| SEC-02A-005 | **CRITICAL** (functional) | `0003` revoked `anon` `EXECUTE` on `has_staff_permission()`/`is_active_staff()` while its own public-table policies call them under `anon` → `permission denied for function` aborts **anon catalogue reads and guest checkout** for any row failing the public arm (e.g. a draft product). Storefront would have been broken on first hosted application. | **FIXED** (forward-only) | `0004_has_staff_permission_anon_execute.sql`: anon EXECUTE on exactly the two policy-referenced helpers (bodies return `false` for anon); `staff_permission_keys` stays denied | reproduced in harness pre-fix; post-fix: T11.x/T14.3/T16.1 PASS; `schema-verification.txt` check 8 |
| SEC-02A-006 | **LOW** | Dashboard "Registered staff" KPI under-counted for roles without `staff.read` (RLS self-read returned 1 row, presented as a total); audit panel showed "No audit events yet" to users who cannot read audit. | **FIXED** (app layer, commit `3493c00`) | `getDashboardData` permission gates: staff query only with `staff.read` (KPI → `Restricted`, null-not-zero in metrics), audit panel → permission notice with `audit.read` | `tests/admin-metrics.test.ts` (new case, 29/29), tsc/lint/build/e2e green |
| SEC-02A-007 | **INFORMATIONAL** | Documentation drift: docs 03/05/06 stated "15 permissions / 65 grants"; actual matrix is **17 keys / 69 seeded grants** (SQL↔TS parity tests always enforced the real value). | **FIXED** | docs corrected in `3493c00` | `tests/admin-permissions.test.ts` parity both directions |

## Attack classes exercised with no exploitable result

- Forged JWT `role` claim (`service_role`/`auditor`) under a non-privileged PG role → zero extra rows (T12.14/12.15).
- `NULL` and SQL-injection-shaped permission strings through SECURITY DEFINER helpers → `false`, no dynamic SQL (T16.6/16.7).
- Identity substitution (foreign UUIDs as `p_staff_id`) → `false` (T16.8/16.9).
- Client attempts to truncate/drop/disable audit protections, even as privileged staff → denied (T13.8–13.10); owner tamper → blocked by trigger (T13.11).
- Role self-escalation (ADMIN → SUPER_ADMIN) → no client write path (T17.8); broad-permission probes by limited roles → 0 extra rows (T17.2–17.7).
- TRUNCATE/REFERENCES/TRIGGER grants on public tables for client roles → revoked (0006; `schema-verification.txt` check 10).

## Explicitly NOT claimed

- No hosted Supabase request was validated (plan limit) — see BLOCKED gates, doc 12.
- No claim is made that guest-open-order ownership (SEC-02A-003) is fixed.
- Local-harness green is **not** presented as hosted acceptance.
