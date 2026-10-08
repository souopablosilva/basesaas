import { and, eq } from "drizzle-orm";
import { getDb } from "@saas/db";
import { planDefinitions, planEntitlements, planVersions } from "@saas/db/schema";
import { PLAN_DEFINITIONS, PLAN_ENTITLEMENTS, PLAN_KEYS } from "./plans";

let catalogReady: Promise<void> | null = null;

export function ensureEntitlementCatalog() {
  catalogReady ??= upsertCatalog();
  return catalogReady;
}

async function upsertCatalog() {
  const db = getDb();
  for (const key of PLAN_KEYS) {
    const definition = PLAN_DEFINITIONS[key];
    await db
      .insert(planDefinitions)
      .values({ key, name: definition.name, status: "active" })
      .onConflictDoUpdate({
        target: planDefinitions.key,
        set: { name: definition.name, status: "active" },
      });

    const [existing] = await db
      .select()
      .from(planVersions)
      .where(and(eq(planVersions.planKey, key), eq(planVersions.version, 1)))
      .limit(1);

    const version =
      existing ??
      (
        await db
          .insert(planVersions)
          .values({
            planKey: key,
            version: 1,
            priceCents: definition.priceCents,
            currency: "BRL",
            interval: "month",
          })
          .returning()
      )[0];

    if (!version) throw new Error(`Failed to persist plan version for ${key}.`);

    for (const [featureKey, value] of Object.entries(PLAN_ENTITLEMENTS[key])) {
      await db
        .insert(planEntitlements)
        .values({
          planVersionId: version.id,
          featureKey,
          value: String(value),
        })
        .onConflictDoUpdate({
          target: [planEntitlements.planVersionId, planEntitlements.featureKey],
          set: { value: String(value) },
        });
    }
  }
}
