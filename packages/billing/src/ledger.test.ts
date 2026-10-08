import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@saas/db";
import { billingEvents, organizations } from "@saas/db/schema";
import { hashPayload, processBillingEvent } from "./ledger";
import type { StripeLikeEvent } from "./verify";

const hasDb = Boolean(process.env.DATABASE_URL?.trim());

function event(id: string, organizationId: string): StripeLikeEvent {
  return {
    id,
    type: "checkout.session.completed",
    data: {
      object: {
        mode: "subscription",
        metadata: { billing_subject_id: organizationId, plan_key: "growth" },
      },
    },
  };
}

describe.skipIf(!hasDb)("processBillingEvent", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("applies a duplicate evt_ once under concurrency", async () => {
    const organizationId = randomUUID();
    await getDb()
      .insert(organizations)
      .values({ id: organizationId, name: "ledger-test", slug: `ledger-${organizationId.slice(0, 8)}`, createdAt: new Date() });
    const evt = event(`evt_test_${randomUUID()}`, organizationId);
    const hash = hashPayload(JSON.stringify(evt));
    let applies = 0;
    const apply = async () => {
      applies += 1;
    };

    await Promise.all([
      processBillingEvent(evt, hash, apply as never),
      processBillingEvent(evt, hash, apply as never),
    ]);

    expect(applies).toBe(1);
    const [row] = await getDb()
      .select()
      .from(billingEvents)
      .where(and(eq(billingEvents.provider, "stripe"), eq(billingEvents.providerEventId, evt.id)))
      .limit(1);
    expect(row?.status).toBe("processed");
    await getDb().delete(billingEvents).where(eq(billingEvents.providerEventId, evt.id));
    await getDb().delete(organizations).where(eq(organizations.id, organizationId));
  });

  it("returns 200-style ignore when billing_subject_id is missing", async () => {
    const evt: StripeLikeEvent = {
      id: `evt_test_${randomUUID()}`,
      type: "invoice.paid",
      data: { object: { metadata: {} } },
    };
    const result = await processBillingEvent(evt, hashPayload(evt.id));
    expect(result.status).toBe("ignored");
    await getDb().delete(billingEvents).where(eq(billingEvents.providerEventId, evt.id));
  });
});
