import { NextResponse, type NextRequest } from "next/server";

/**
 * First gate for the administration area (Phase 02A) and the buyer account
 * area (Phase 02B).
 *
 * Presence of a Supabase Auth session cookie is required before any /admin
 * (non-login) or /account (non-login) route is even rendered — unauthenticated
 * requests are bounced to the area's login page. This is defence in depth: the
 * authoritative identity, staff-role and permission checks run server-side in
 * src/app/admin/(panel)/layout.tsx and in each page via requireStaff() /
 * requirePermission() (migration 0003 RLS enforces the database layer); the
 * buyer area resolves the profile + verification status per request in
 * src/lib/supabase/account.ts (migration 0007 RLS enforces the database layer).
 *
 * When Supabase is not configured there are no session cookies, so every
 * protected request lands on the respective login page, which shows an honest
 * database-connection warning.
 */

const ADMIN_LOGIN_PATH = "/admin/login";
const ACCOUNT_LOGIN_PATH = "/account/login";
const ACCOUNT_SIGNUP_PATH = "/account/signup";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.includes("auth-token") && cookie.value.length > 0);

  // ── Administration area (staff) ──────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    if (pathname === ADMIN_LOGIN_PATH) return NextResponse.next();

    if (!hasSessionCookie) {
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_LOGIN_PATH;
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // ── Buyer account area (storefront) ──────────────────────────────────────
  if (pathname.startsWith("/account")) {
    if (pathname === ACCOUNT_LOGIN_PATH || pathname === ACCOUNT_SIGNUP_PATH) {
      return NextResponse.next();
    }

    if (!hasSessionCookie) {
      const url = request.nextUrl.clone();
      url.pathname = ACCOUNT_LOGIN_PATH;
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
