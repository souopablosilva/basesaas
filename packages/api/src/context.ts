import { auth } from "@saas/auth";
import { loadSupportSession } from "./support";

export type CookieWriter = {
  set: (name: string, value: string, options: { httpOnly?: boolean; sameSite?: "lax" | "strict" | "none"; secure?: boolean; path?: string; maxAge?: number }) => void;
  delete: (name: string) => void;
};

const noopCookies: CookieWriter = {
  set: () => undefined,
  delete: () => undefined,
};

export async function createTRPCContext(opts: { headers: Headers; cookies?: CookieWriter }) {
  const session = await auth.api.getSession({
    headers: opts.headers,
    query: { disableCookieCache: true },
  });
  const supportSession = session ? await loadSupportSession(opts.headers, session.user.id) : null;

  return {
    headers: opts.headers,
    cookies: opts.cookies ?? noopCookies,
    session,
    user: session?.user ?? null,
    supportSession,
  };
}

export type TrpcContext = Awaited<ReturnType<typeof createTRPCContext>>;

export async function resolveAppGate(headers: Headers) {
  const session = await auth.api.getSession({
    headers,
    query: { disableCookieCache: true },
  });
  if (!session) return { kind: "unauthenticated" as const };
  const supportSession = await loadSupportSession(headers, session.user.id);
  if (supportSession) {
    return { kind: "support" as const, session, supportSession };
  }
  if (session.session.activeOrganizationId) {
    return { kind: "member" as const, session };
  }
  return { kind: "needs-onboarding" as const, session };
}

export async function resolvePlatformGate(headers: Headers) {
  const session = await auth.api.getSession({
    headers,
    query: { disableCookieCache: true },
  });
  if (!session) return { kind: "unauthenticated" as const };
  if (session.user.role !== "super_admin") return { kind: "forbidden" as const, session };
  return { kind: "platform" as const, session };
}
