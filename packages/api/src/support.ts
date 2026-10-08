import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@saas/db";
import { organizations, supportSessions } from "@saas/db/schema";
import {
  SUPPORT_COOKIE_NAME,
  readCookie,
  supportCookieOptions,
} from "@saas/security";
import type { CookieWriter } from "./context";

const TTL_MS = 30 * 60 * 1000;
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadSupportSession(headers: Headers, userId: string) {
  const id = readCookie(headers.get("cookie"), SUPPORT_COOKIE_NAME);
  if (!id || !SESSION_ID.test(id)) return null;
  const now = new Date();
  const [row] = await getDb()
    .select()
    .from(supportSessions)
    .where(
      and(
        eq(supportSessions.id, id),
        eq(supportSessions.platformUserId, userId),
        isNull(supportSessions.revokedAt),
        gt(supportSessions.expiresAt, now),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function startSupportSession(input: {
  organizationId: string;
  platformUserId: string;
  reason: string;
  cookies: CookieWriter;
  secure: boolean;
}) {
  const [org] = await getDb()
    .select({ id: organizations.id, name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, input.organizationId))
    .limit(1);
  if (!org) return null;

  await getDb()
    .update(supportSessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(supportSessions.platformUserId, input.platformUserId), isNull(supportSessions.revokedAt)));

  const [row] = await getDb()
    .insert(supportSessions)
    .values({
      organizationId: org.id,
      platformUserId: input.platformUserId,
      reason: input.reason,
      mode: "read_only",
      expiresAt: new Date(Date.now() + TTL_MS),
    })
    .returning();
  if (!row) return null;

  input.cookies.set(SUPPORT_COOKIE_NAME, row.id, supportCookieOptions({ secure: input.secure }));
  return { ...row, organizationName: org.name };
}

export async function endSupportSession(input: { userId: string; headers: Headers; cookies: CookieWriter }) {
  const id = readCookie(input.headers.get("cookie"), SUPPORT_COOKIE_NAME);
  if (id && SESSION_ID.test(id)) {
    await getDb()
      .update(supportSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(supportSessions.id, id), eq(supportSessions.platformUserId, input.userId)));
  }
  input.cookies.delete(SUPPORT_COOKIE_NAME);
}
