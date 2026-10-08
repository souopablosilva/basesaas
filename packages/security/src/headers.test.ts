import { describe, expect, it } from "vitest";
import {
  contentSecurityPolicy,
  readCookie,
  securityHeaders,
  sessionCookieOptions,
  usesSecureCookies,
  SUPPORT_COOKIE_MAX_AGE,
  SUPPORT_COOKIE_NAME,
  supportCookieOptions,
} from "./index";

describe("securityHeaders", () => {
  it("always forbids framing, sniffing, and cross-origin embedding", () => {
    const map = Object.fromEntries(securityHeaders({ isDev: false }).map((h) => [h.key, h.value]));
    expect(map["X-Frame-Options"]).toBe("DENY");
    expect(map["X-Content-Type-Options"]).toBe("nosniff");
    expect(map["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(map["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(map["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(map["Content-Security-Policy"]).toContain("object-src 'none'");
    expect(map["Strict-Transport-Security"]).toContain("max-age=63072000");
  });

  it("does not send HSTS on local HTTP", () => {
    const keys = securityHeaders({ isDev: true }).map((h) => h.key);
    expect(keys).not.toContain("Strict-Transport-Security");
  });

  it("keeps unsafe-eval out of production CSP", () => {
    expect(contentSecurityPolicy({ isDev: false })).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy({ isDev: true })).toContain("unsafe-eval");
  });
});

describe("sessionCookieOptions", () => {
  it("never uses SameSite=None", () => {
    expect(sessionCookieOptions({ secure: true }).sameSite).toBe("lax");
    expect(sessionCookieOptions({ secure: true }).httpOnly).toBe(true);
    expect(sessionCookieOptions({ secure: false }).secure).toBe(false);
    expect(sessionCookieOptions({ secure: true }).secure).toBe(true);
  });
});

describe("usesSecureCookies", () => {
  it("stays off only for local HTTP and fails closed otherwise", () => {
    expect(usesSecureCookies("http://127.0.0.1:3002")).toBe(false);
    expect(usesSecureCookies("http://localhost:3000")).toBe(false);
    expect(usesSecureCookies("https://127.0.0.1:3000")).toBe(true);
    expect(usesSecureCookies("https://app.example.com")).toBe(true);
    expect(usesSecureCookies("http://app.example.com")).toBe(true);
    expect(usesSecureCookies("not a url")).toBe(true);
  });
});

describe("supportCookieOptions", () => {
  it("is httpOnly Lax, never stores the org id, and expires in 30 minutes", () => {
    expect(SUPPORT_COOKIE_NAME).toBe("saas_support_session");
    expect(SUPPORT_COOKIE_MAX_AGE).toBe(1800);
    const options = supportCookieOptions({ secure: true });
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(options.secure).toBe(true);
    expect(options.path).toBe("/");
    expect(options.maxAge).toBe(1800);
  });
});

describe("readCookie", () => {
  it("reads a named cookie and ignores the others", () => {
    expect(readCookie("a=1; saas_support_session=abc-id; b=2", SUPPORT_COOKIE_NAME)).toBe("abc-id");
    expect(readCookie(null, SUPPORT_COOKIE_NAME)).toBeNull();
  });
});
