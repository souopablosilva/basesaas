import { desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getDb } from "@saas/db";
import { organizationBilling, organizations } from "@saas/db/schema";
import { integrationsRouter } from "./integrations";
import { platformAdminProcedures } from "./platform-admin";
import { usesSecureCookies } from "@saas/security";
import { endSupportSession, startSupportSession } from "./support";
import { platformProcedure, router } from "./trpc";

export const platformRouter = router({
  integrations: integrationsRouter,
  ...platformAdminProcedures,
  orgs: platformProcedure.query(async () => {
    return getDb()
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        createdAt: organizations.createdAt,
        planKey: organizationBilling.planKey,
        billingStatus: organizationBilling.status,
      })
      .from(organizations)
      .leftJoin(organizationBilling, eq(organizations.id, organizationBilling.organizationId))
      .orderBy(desc(organizations.createdAt));
  }),
  org: platformProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ input }) => {
    const [row] = await getDb()
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        logo: organizations.logo,
        createdAt: organizations.createdAt,
        planKey: organizationBilling.planKey,
        billingStatus: organizationBilling.status,
        trialEndsAt: organizationBilling.trialEndsAt,
        currentPeriodEndsAt: organizationBilling.currentPeriodEndsAt,
        timezone: organizationBilling.timezone,
        legalName: organizationBilling.legalName,
      })
      .from(organizations)
      .leftJoin(organizationBilling, eq(organizations.id, organizationBilling.organizationId))
      .where(eq(organizations.id, input.id))
      .limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Cliente não encontrado." });
    return row;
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
        throw new Error("Cliente não encontrado.");
      }
      return { ok: true as const, organizationId: row.organizationId };
    }),
  endSupport: platformProcedure.mutation(async ({ ctx }) => {
    await endSupportSession({ userId: ctx.user.id, headers: ctx.headers, cookies: ctx.cookies });
    return { ok: true as const };
  }),
});
