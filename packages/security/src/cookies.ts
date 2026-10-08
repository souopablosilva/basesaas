/**
 * Session cookies are httpOnly + SameSite=Lax + Secure in production.
 * Never SameSite=None (Manus iframe leftover). Proxy only checks presence.
 */
export const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
] as const;

export type SessionCookieName = (typeof SESSION_COOKIE_NAMES)[number];

/** Secure cookies follow the public URL. Local HTTP is the only exception. */
export function usesSecureCookies(appUrl: string) {
  try {
    const url = new URL(appUrl);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return !(local && url.protocol === "http:");
  } catch {
    return true;
  }
}

export function sessionCookieOptions(input: { secure: boolean }) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: input.secure,
    path: "/",
  };
}

/** Read-only support impersonation. Value is the session row UUID, never the org id. */
export const SUPPORT_COOKIE_NAME = "saas_support_session";
export const SUPPORT_COOKIE_MAX_AGE = 30 * 60;

export function supportCookieOptions(input: { secure: boolean }) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: input.secure,
    path: "/",
    maxAge: SUPPORT_COOKIE_MAX_AGE,
  };
}

export function readCookie(cookieHeader: string | null, name: string) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}
