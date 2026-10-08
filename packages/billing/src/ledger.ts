import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@saas/db";
import { billingEvents } from "@saas/db/schema";
import { applyOrganizationBilling } from "./apply";
import { billingSubjectIdFromObject } from "./metadata";
import type { StripeLikeEvent } from "./verify";

export function hashPayload(raw: string | Buffer) {
  return createHash("sha256").update(typeof raw === "string" ? raw : raw).digest("hex");
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export async function processBillingEvent(
  event: StripeLikeEvent,
  payloadHash: string,
  apply: typeof applyOrganizationBilling = applyOrganizationBilling,
) {
  const organizationId = billingSubjectIdFromObject(asObject(event.data?.object));
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      await tx
        .insert(billingEvents)
        .values({
          provider: "stripe",
          providerEventId: event.id,
          type: event.type,
          status: "received",
          organizationId,
          payloadHash,
        })
        .onConflictDoNothing();

      const [row] = await tx
        .select()
        .from(billingEvents)
        .where(and(eq(billingEvents.provider, "stripe"), eq(billingEvents.providerEventId, event.id)))
        .for("update")
        .limit(1);

      if (!row) throw new Error("billing event row missing after insert.");
      if (row.status === "processed") return { status: "duplicate" as const, organizationId: row.organizationId };

      if (!organizationId) {
        await tx
          .update(billingEvents)
          .set({ status: "failed", lastError: "no billing_subject_id", attemptCount: row.attemptCount + 1 })
          .where(eq(billingEvents.id, row.id));
        return { status: "ignored" as const, organizationId: null };
      }

      await apply(organizationId, event, new Date(), tx);
      await tx
        .update(billingEvents)
        .set({
          status: "processed",
          processedAt: new Date(),
          attemptCount: row.attemptCount + 1,
          lastError: null,
          organizationId,
        })
        .where(eq(billingEvents.id, row.id));
      return { status: "processed" as const, organizationId };
    });
  } catch (error) {
    await db
      .update(billingEvents)
      .set({
        status: "failed",
        lastError: error instanceof Error ? error.message.slice(0, 500) : "apply failed",
      })
      .where(and(eq(billingEvents.provider, "stripe"), eq(billingEvents.providerEventId, event.id)));
    throw error;
  }
}
