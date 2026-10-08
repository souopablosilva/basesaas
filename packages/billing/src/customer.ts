import { eq } from "drizzle-orm";
import { getDb } from "@saas/db";
import { organizationBilling, organizations } from "@saas/db/schema";
import { getOrganizationBilling } from "./entitlements";
import { getStripe } from "./stripe-client";

export async function ensureStripeCustomer(organizationId: string, actorEmail?: string) {
  const billing = await getOrganizationBilling(organizationId);
  if (billing.stripeCustomerId) return billing.stripeCustomerId;

  const [org] = await getDb()
    .select({ name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);

  const customer = await getStripe().customers.create({
    name: org?.name,
    email: actorEmail,
    metadata: {
      billing_subject_id: organizationId,
      app_id: process.env.APP_ID?.trim() || "basesaas",
    },
  });

  await getDb()
    .update(organizationBilling)
    .set({ stripeCustomerId: customer.id })
    .where(eq(organizationBilling.organizationId, organizationId));

  return customer.id;
}
