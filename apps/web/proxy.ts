import { applySecurityHeaders, SESSION_COOKIE_NAMES } from "@saas/security";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const isDev = process.env.NODE_ENV !== "production";

function hasSessionCookie(request: NextRequest) {
  return SESSION_COOKIE_NAMES.some((name) => Boolean(request.cookies.get(name)?.value));
}

function withSecurityHeaders(response: NextResponse) {
  applySecurityHeaders(response.headers, { isDev });
  return response;
}

/**
 * Cookie presence only. Authorization (org, roles, support session) lives in layouts / tRPC.
 * Never treat a cookie as proof of identity here.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/platform" || pathname.startsWith("/platform/")) {
    const next = new URL(pathname.replace(/^\/platform/, "/admin"), request.url);
    next.search = request.nextUrl.search;
    return withSecurityHeaders(NextResponse.redirect(next, 308));
  }

  if ((pathname.startsWith("/app") || pathname.startsWith("/admin")) && !hasSessionCookie(request)) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("callbackUrl", pathname);
    return withSecurityHeaders(NextResponse.redirect(signIn));
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
