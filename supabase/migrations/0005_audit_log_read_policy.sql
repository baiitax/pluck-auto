-- ─────────────────────────────────────────────────────────────────────────────
-- Pluck Automobile — migration 0005 (forward-only corrective)
--
-- Reason (Phase 02A.3 staging validation, finding SEC-02A-001):
-- Migration 0003 intentionally created audit_logs with NO client SELECT
-- policy (service-role only). That over-roted: the authorised reader
-- (staff holding `audit.read` — AUDITOR, ADMIN, SUPER_ADMIN) could never
-- read the audit trail through the application either, because the app
-- queries with the signed-in staff session, not the service role. The
-- acceptance expectation "authorized auditor read works / unauthorized
-- staff read denied" therefore failed (local harness evidence:
-- docs/phase-02/evidence/rls-red1-audit-read.log).
--
-- Correction: grant SELECT strictly to staff holding `audit.read`.
-- Anonymous, ordinary authenticated and staff without `audit.read` remain
-- denied (no policy matches them). Write access remains impossible for all
-- client roles (grants revoked in 0003) and the append-only trigger is
-- untouched.
-- ─────────────────────────────────────────────────────────────────────────────

drop policy if exists audit_logs_staff_read on audit_logs;
create policy audit_logs_staff_read on audit_logs
  for select using (public.has_staff_permission('audit.read'));
