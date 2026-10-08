import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@saas/db";
import { organizations } from "@saas/db/schema";
import { integrationsRouter } from "./integrations";
import { usesSecureCookies } from "@saas/security";
import { endSupportSession, startSupportSession } from "./support";
import { platformProcedure, router } from "./trpc";

export const platformRouter = router({
  integrations: integrationsRouter,
  orgs: platformProcedure.query(async () => {
    return getDb()
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        createdAt: organizations.createdAt,
      })
      .from(organizations)
      .orderBy(desc(organizations.createdAt));
  }),
  startSupport: platformProcedure
    .input(
      z.object({
        organizationId: z.string().uuid(),
        reason: z.string().trim().min(6).max(500),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const row = await startSupportSession({
        organizationId: input.organizationId,
        platformUserId: ctx.user.id,
        reason: input.reason,
        cookies: ctx.cookies,
        secure: usesSecureCookies(process.env.BETTER_AUTH_URL ?? process.env.APP_URL ?? "http://localhost:3000"),
      });
      if (!row) {
        throw new Error("Organização não encontrada.");
      }
      return { ok: true as const, organizationId: row.organizationId };
    }),
  endSupport: platformProcedure.mutation(async ({ ctx }) => {
    await endSupportSession({ userId: ctx.user.id, headers: ctx.headers, cookies: ctx.cookies });
    return { ok: true as const };
  }),
});
