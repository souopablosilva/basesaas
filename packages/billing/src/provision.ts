import { and, eq } from "drizzle-orm";
import { getDb } from "@saas/db";
import { organizationBilling, planVersions } from "@saas/db/schema";
import { ensureEntitlementCatalog } from "./ensure-catalog";

const TRIAL_MS = 14 * 24 * 60 * 60 * 1000;

export async function provisionOrganization(organizationId: string) {
  await ensureEntitlementCatalog();
  const db = getDb();
  const [version] = await db
    .select()
    .from(planVersions)
    .where(and(eq(planVersions.planKey, "starter"), eq(planVersions.version, 1)))
    .limit(1);
  if (!version) throw new Error("Catálogo de planos sem a versão starter.");

  await db
    .insert(organizationBilling)
    .values({
      organizationId,
      status: "trial",
      planKey: "starter",
      planVersionId: version.id,
      trialEndsAt: new Date(Date.now() + TRIAL_MS),
      timezone: "America/Sao_Paulo",
    })
    .onConflictDoNothing();
}
