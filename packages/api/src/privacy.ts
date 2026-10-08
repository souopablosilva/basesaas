import { TRPCError } from "@trpc/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { hashEmail } from "@saas/email";
import { getDb } from "@saas/db";
import { consents, members, sessions, twoFactors, users } from "@saas/db/schema";
import { protectedProcedure, router } from "./trpc";

const CONSENT_KINDS = ["terms", "privacy", "marketing"] as const;

export async function recordConsents(userId: string, kinds: string[], ipHash: string | null) {
  if (kinds.length === 0) return;
  await getDb()
    .insert(consents)
    .values(kinds.map((kind) => ({ userId, kind, ipHash })));
}

export const privacyRouter = router({
  recordSignup: protectedProcedure
    .input(z.object({ marketing: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const ip = ctx.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
      const kinds = CONSENT_KINDS.filter((kind) => kind !== "marketing" || input.marketing);
      await recordConsents(ctx.user.id, kinds, ip ? hashEmail(ip) : null);
      return { ok: true as const };
    }),
  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    const owned = await getDb()
      .select({ n: count() })
      .from(members)
      .where(and(eq(members.userId, ctx.user.id), eq(members.role, "owner")));
    if (Number(owned[0]?.n ?? 0) > 0) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Transfira ou exclua as organizações das quais você é proprietário antes de apagar a conta.",
      });
    }
    const tombstone = `deleted-${ctx.user.id}@invalid.local`;
    await getDb().delete(sessions).where(eq(sessions.userId, ctx.user.id));
    await getDb().delete(twoFactors).where(eq(twoFactors.userId, ctx.user.id));
    await getDb().delete(members).where(eq(members.userId, ctx.user.id));
    await getDb()
      .update(users)
      .set({
        name: "Conta excluída",
        email: tombstone,
        emailVerified: false,
        image: null,
        twoFactorEnabled: false,
        banned: true,
        banReason: "account_deleted",
      })
      .where(eq(users.id, ctx.user.id));
    return { ok: true as const };
  }),
});

export { CONSENT_KINDS };
