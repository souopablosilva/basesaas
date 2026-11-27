import { desc, eq } from "drizzle-orm";
import { getDb } from "@saas/db";
import { planDefinitions, planEntitlements, planVersions } from "@saas/db/schema";
import { ensureEntitlementCatalog } from "./ensure-catalog";
import {
  formatPlanPrice,
  PLAN_DEFINITIONS,
  PLAN_KEYS,
  valuesFromPlan,
  type PlanKey,
} from "./plans";

export type PlanEntitlementDisplay = {
  "limit.members": number;
  "quota.emails": number;
};

export type PublicPlan = {
  key: PlanKey;
  name: string;
  priceCents: number;
  priceLabel: string;
  interval: "mês" | null;
  entitlements: PlanEntitlementDisplay;
};

export type AdminPlan = PublicPlan & { active: boolean };

async function latestVersion(planKey: PlanKey) {
  const [version] = await getDb()
    .select()
    .from(planVersions)
    .where(eq(planVersions.planKey, planKey))
    .orderBy(desc(planVersions.version))
    .limit(1);
  return version;
}

async function readPlan(planKey: PlanKey, name: string): Promise<PublicPlan> {
  const version = await latestVersion(planKey);
  const values = valuesFromPlan(planKey) as PlanEntitlementDisplay;
  if (version) {
    const rows = await getDb()
      .select()
      .from(planEntitlements)
      .where(eq(planEntitlements.planVersionId, version.id));
    for (const row of rows) {
      if (row.featureKey === "limit.members" || row.featureKey === "quota.emails") {
        const parsed = Number(row.value);
        if (Number.isFinite(parsed)) values[row.featureKey] = parsed;
      }
    }
  }
  const priceCents = version?.priceCents ?? PLAN_DEFINITIONS[planKey].priceCents;
  return {
    key: planKey,
    name,
    priceCents,
    priceLabel: formatPlanPrice(priceCents),
    interval: planKey === "starter" ? null : "mês",
    entitlements: values,
  };
}

export async function listPublicPlans(): Promise<PublicPlan[]> {
  await ensureEntitlementCatalog();
  const defs = await getDb().select().from(planDefinitions).where(eq(planDefinitions.status, "active"));
  const plans: PublicPlan[] = [];
  for (const key of PLAN_KEYS) {
    const def = defs.find((row) => row.key === key);
    if (!def) continue;
    plans.push(await readPlan(key, def.name));
  }
  return plans;
}

export async function listPlansForAdmin(): Promise<AdminPlan[]> {
  await ensureEntitlementCatalog();
  const defs = await getDb().select().from(planDefinitions);
  const plans: AdminPlan[] = [];
  for (const key of PLAN_KEYS) {
    const def = defs.find((row) => row.key === key);
    if (!def) continue;
    plans.push({ ...(await readPlan(key, def.name)), active: def.status === "active" });
  }
  return plans;
}

export async function updatePlan(input: {
  key: PlanKey;
  name: string;
  priceCents: number;
  members: number;
  emails: number;
  active: boolean;
}) {
  await ensureEntitlementCatalog();
  const db = getDb();
  await db
    .update(planDefinitions)
    .set({ name: input.name, status: input.active ? "active" : "hidden" })
    .where(eq(planDefinitions.key, input.key));
  const version = await latestVersion(input.key);
  if (!version) throw new Error(`Plano ${input.key} sem versão persistida.`);
  await db.update(planVersions).set({ priceCents: input.priceCents }).where(eq(planVersions.id, version.id));
  const entries = [
    ["limit.members", input.members],
    ["quota.emails", input.emails],
  ] as const;
  for (const [featureKey, value] of entries) {
    await db
      .insert(planEntitlements)
      .values({ planVersionId: version.id, featureKey, value: String(value) })
      .onConflictDoUpdate({
        target: [planEntitlements.planVersionId, planEntitlements.featureKey],
        set: { value: String(value) },
      });
  }
  return { ok: true as const };
}
