import { and, count, desc, eq, gt, isNull, or } from "drizzle-orm";
import { getDb } from "@saas/db";
import {
  entitlementOverrides,
  invitations,
  members,
  notes,
  organizationBilling,
  planEntitlements,
} from "@saas/db/schema";
import { EntitlementError } from "./errors";
import { assertFeatureEnabled, assertWithinLimit } from "./limits";
import {
  PLAN_KEYS,
  parseEntitlementValue,
  valuesFromPlan,
  type EntitlementValues,
  type FeatureKey,
  type PlanKey,
} from "./plans";
import { provisionOrganization } from "./provision";
import { effectiveBillingStatus, type BillingStatus } from "./status";

export async function getOrganizationBilling(organizationId: string) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(organizationBilling)
    .where(eq(organizationBilling.organizationId, organizationId))
    .limit(1);
  if (existing) return existing;
  await provisionOrganization(organizationId);
  const [created] = await db
    .select()
    .from(organizationBilling)
    .where(eq(organizationBilling.organizationId, organizationId))
    .limit(1);
  if (!created) throw new Error("Failed to provision organization billing.");
  return created;
}

export async function getEffectiveBillingStatus(organizationId: string, now = new Date()): Promise<BillingStatus> {
  return effectiveBillingStatus(await getOrganizationBilling(organizationId), now);
}

export async function getOrganizationEntitlementValues(organizationId: string): Promise<EntitlementValues> {
  const billing = await getOrganizationBilling(organizationId);
  const planKey: PlanKey = PLAN_KEYS.includes(billing.planKey as PlanKey) ? (billing.planKey as PlanKey) : "starter";
  const values = valuesFromPlan(planKey);

  if (billing.planVersionId) {
    const rows = await getDb()
      .select()
      .from(planEntitlements)
      .where(eq(planEntitlements.planVersionId, billing.planVersionId));
    for (const row of rows) {
      const parsed = parseEntitlementValue(row.featureKey, row.value);
      if (row.featureKey in values) {
        (values as Record<string, boolean | number>)[row.featureKey] = parsed as never;
      }
    }
  }

  const now = new Date();
  const overrides = await getDb()
    .select()
    .from(entitlementOverrides)
    .where(
      and(
        eq(entitlementOverrides.organizationId, organizationId),
        isNull(entitlementOverrides.revokedAt),
        or(isNull(entitlementOverrides.expiresAt), gt(entitlementOverrides.expiresAt, now)),
      ),
    )
    .orderBy(desc(entitlementOverrides.createdAt));

  const seen = new Set<string>();
  for (const override of overrides) {
    if (seen.has(override.featureKey)) continue;
    seen.add(override.featureKey);
    const parsed = parseEntitlementValue(override.featureKey, override.value);
    if (override.featureKey in values) {
      (values as Record<string, boolean | number>)[override.featureKey] = parsed as never;
    }
  }

  return values;
}

export async function requireEntitlement(organizationId: string, featureKey: FeatureKey) {
  const values = await getOrganizationEntitlementValues(organizationId);
  assertFeatureEnabled(values[featureKey], featureKey);
}

export async function requireWithinLimit(
  organizationId: string,
  featureKey: FeatureKey,
  nextTotal: () => number | Promise<number>,
) {
  const values = await getOrganizationEntitlementValues(organizationId);
  assertWithinLimit(values[featureKey], await nextTotal(), featureKey);
}

export async function countMembersAndPendingInvites(organizationId: string) {
  const db = getDb();
  const [memberRow] = await db
    .select({ n: count() })
    .from(members)
    .where(eq(members.organizationId, organizationId));
  const [inviteRow] = await db
    .select({ n: count() })
    .from(invitations)
    .where(and(eq(invitations.organizationId, organizationId), eq(invitations.status, "pending")));
  return Number(memberRow?.n ?? 0) + Number(inviteRow?.n ?? 0);
}

export async function countNotes(organizationId: string) {
  const [row] = await getDb().select({ n: count() }).from(notes).where(eq(notes.organizationId, organizationId));
  return Number(row?.n ?? 0);
}

export function isEntitlementError(error: unknown): error is EntitlementError {
  return error instanceof EntitlementError;
}
