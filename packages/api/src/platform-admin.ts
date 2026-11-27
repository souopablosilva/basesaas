import { getDb, getPlatformSettings, savePlatformSettings } from "@saas/db";
import { organizationBilling, organizations } from "@saas/db/schema";
import { listPlansForAdmin, updatePlan, PLAN_KEYS } from "@saas/billing";
import { count, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { platformProcedure } from "./trpc";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function asNumber(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export const platformAdminProcedures = {
  overview: platformProcedure.query(async () => {
    const db = getDb();
    const since = new Date(Date.now() - WEEK_MS);
    const [orgs, orgsRecent, billingRows, withoutBilling] = await Promise.all([
      db.select({ value: count() }).from(organizations),
      db.select({ value: count() }).from(organizations).where(gte(organizations.createdAt, since)),
      db
        .select({ status: organizationBilling.status, value: count() })
        .from(organizationBilling)
        .groupBy(organizationBilling.status),
      db
        .select({ value: count() })
        .from(organizations)
        .leftJoin(organizationBilling, eq(organizations.id, organizationBilling.organizationId))
        .where(sql`${organizationBilling.organizationId} is null`),
    ]);

    return {
      organizations: {
        total: asNumber(orgs[0]?.value),
        last7Days: asNumber(orgsRecent[0]?.value),
        withoutBilling: asNumber(withoutBilling[0]?.value),
      },
      billing: billingRows.map((row) => ({ status: row.status, count: asNumber(row.value) })),
    };
  }),
  settings: platformProcedure.query(async () => getPlatformSettings()),
  plans: platformProcedure.query(async () => listPlansForAdmin()),
  updatePlan: platformProcedure
    .input(
      z.object({
        key: z.enum(PLAN_KEYS),
        name: z.string().trim().min(1).max(80),
        priceCents: z.number().int().min(0).max(100_000_000),
        members: z.number().int().min(1).max(100_000),
        emails: z.number().int().min(0).max(10_000_000),
        active: z.boolean(),
      }),
    )
    .mutation(async ({ input }) => updatePlan(input)),
  updateSettings: platformProcedure
    .input(
      z.object({
        signupEnabled: z.boolean(),
        supportEmail: z.union([z.literal(""), z.string().trim().email().max(200)]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await savePlatformSettings({
        signupEnabled: input.signupEnabled,
        supportEmail: input.supportEmail.trim() || null,
        updatedByUserId: ctx.user.id,
      });
      return getPlatformSettings();
    }),
};
