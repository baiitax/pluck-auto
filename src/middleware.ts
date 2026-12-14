import { NextResponse, type NextRequest } from "next/server";

/**
 * First gate for the administration area (Phase 02A).
 *
 * Presence of a Supabase Auth session cookie is required before any /admin
 * (non-login) route is even rendered — unauthenticated requests are bounced
 * to /admin/login. This is defence in depth: the authoritative identity,
 * staff-role and permission checks run server-side in
 * src/app/admin/(panel)/layout.tsx and in each page via requireStaff() /
 * requirePermission() (migration 0003 RLS enforces the database layer).
 *
 * When Supabase is not configured there are no session cookies, so every
 * /admin request lands on the login page, which shows an honest
 * database-connection warning.
 */

const LOGIN_PATH = "/admin/login";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === LOGIN_PATH) return NextResponse.next();

  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.includes("auth-token") && cookie.value.length > 0);

  if (!hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
