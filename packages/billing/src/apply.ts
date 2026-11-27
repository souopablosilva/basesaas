import { and, eq } from "drizzle-orm";
import { getDb } from "@saas/db";
import { organizationBilling, planVersions } from "@saas/db/schema";
import { ensureEntitlementCatalog } from "./ensure-catalog";
import { PLAN_KEYS, type PlanKey } from "./plans";
import type { StripeLikeEvent } from "./verify";

export type BillingDb = Pick<ReturnType<typeof getDb>, "select" | "update">;

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function stringField(object: Record<string, unknown>, key: string) {
  const value = object[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" && id.trim()) return id.trim();
  }
  return null;
}

function planKeyFrom(object: Record<string, unknown>): PlanKey | null {
  const metadata = asObject(object.metadata);
  const key = stringField(metadata, "plan_key");
  if (key && (PLAN_KEYS as readonly string[]).includes(key)) return key as PlanKey;
  return null;
}

function unixToDate(value: unknown) {
  return typeof value === "number" && value > 0 ? new Date(value * 1000) : null;
}

function mapSubscriptionStatus(status: string | null) {
  if (status === "active" || status === "trialing") return "active";
  if (status === "past_due") return "past_due";
  if (status === "canceled" || status === "unpaid" || status === "incomplete_expired") return "canceled";
  return null;
}

async function planVersionId(tx: BillingDb, planKey: PlanKey) {
  const [row] = await tx
    .select({ id: planVersions.id })
    .from(planVersions)
    .where(and(eq(planVersions.planKey, planKey), eq(planVersions.version, 1)))
    .limit(1);
  if (!row) throw new Error(`Catálogo de planos sem a versão ${planKey}.`);
  return row.id;
}

async function grantPix(tx: BillingDb, organizationId: string, object: Record<string, unknown>, now: Date) {
  const planKey = planKeyFrom(object) ?? planKeyFrom(asObject(object.metadata));
  if (!planKey || planKey === "starter") return;
  const [current] = await tx
    .select()
    .from(organizationBilling)
    .where(eq(organizationBilling.organizationId, organizationId))
    .limit(1);
  if (
    current?.status === "active" &&
    current.planKey === planKey &&
    current.currentPeriodEndsAt &&
    current.currentPeriodEndsAt > now
  ) {
    return;
  }
  await tx
    .update(organizationBilling)
    .set({
      status: "active",
      planKey,
      planVersionId: await planVersionId(tx, planKey),
      stripeCustomerId: stringField(object, "customer") ?? current?.stripeCustomerId ?? null,
      stripeSubscriptionId: null,
      currentPeriodEndsAt: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000),
    })
    .where(eq(organizationBilling.organizationId, organizationId));
}

export async function applyOrganizationBilling(
  organizationId: string,
  event: StripeLikeEvent,
  now = new Date(),
  db: BillingDb = getDb(),
) {
  await ensureEntitlementCatalog();
  const tx = db;
  const object = asObject(event.data?.object);
  const customer = stringField(object, "customer");

  switch (event.type) {
    case "checkout.session.completed": {
      const mode = stringField(object, "mode");
      const planKey = planKeyFrom(object);
      if (mode === "payment") {
        await grantPix(tx, organizationId, object, now);
        return;
      }
      if (mode === "subscription" && planKey) {
        await tx
          .update(organizationBilling)
          .set({
            status: "active",
            planKey,
            planVersionId: await planVersionId(tx, planKey),
            stripeCustomerId: customer,
            stripeSubscriptionId: stringField(object, "subscription"),
          })
          .where(eq(organizationBilling.organizationId, organizationId));
      }
      return;
    }
    case "customer.subscription.updated": {
      const status = mapSubscriptionStatus(stringField(object, "status"));
      if (!status) return;
      const planKey = planKeyFrom(object);
      await tx
        .update(organizationBilling)
        .set({
          status,
          ...(planKey
            ? { planKey, planVersionId: await planVersionId(tx, planKey) }
            : {}),
          stripeCustomerId: customer,
          stripeSubscriptionId: stringField(object, "id"),
          currentPeriodEndsAt: unixToDate(object.current_period_end),
        })
        .where(eq(organizationBilling.organizationId, organizationId));
      return;
    }
    case "customer.subscription.deleted": {
      await tx
        .update(organizationBilling)
        .set({
          status: "canceled",
          stripeSubscriptionId: stringField(object, "id"),
          stripeCustomerId: customer,
        })
        .where(eq(organizationBilling.organizationId, organizationId));
      return;
    }
    case "invoice.paid": {
      await tx
        .update(organizationBilling)
        .set({
          status: "active",
          stripeCustomerId: customer,
          stripeSubscriptionId: stringField(object, "subscription"),
          currentPeriodEndsAt: unixToDate(object.period_end) ?? unixToDate(asObject(object.lines).period_end),
        })
        .where(eq(organizationBilling.organizationId, organizationId));
      return;
    }
    case "invoice.payment_failed": {
      await tx
        .update(organizationBilling)
        .set({ status: "past_due", stripeCustomerId: customer })
        .where(eq(organizationBilling.organizationId, organizationId));
      return;
    }
    case "payment_intent.succeeded": {
      await grantPix(tx, organizationId, object, now);
      return;
    }
    default:
      return;
  }
}
