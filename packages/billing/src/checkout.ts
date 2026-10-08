import { listIntegrationSelections } from "@saas/db";
import { resolveEnabledPaymentProviders } from "./catalog";
import { BillingConfigError } from "./errors";
import { ensureStripeCustomer } from "./customer";
import { createBillingMetadata } from "./metadata";
import { PLAN_KEYS, type PlanKey } from "./plans";
import { stripePriceId, type CheckoutMethod } from "./prices";
import { getStripe } from "./stripe-client";

export type OrgCheckoutInput = {
  organizationId: string;
  userId: string;
  userEmail?: string;
  planKey: PlanKey;
  method: CheckoutMethod;
};

function isPlanKey(value: string): value is PlanKey {
  return (PLAN_KEYS as readonly string[]).includes(value);
}

export function checkoutPolicyError(planKey: string, method: CheckoutMethod) {
  if (!isPlanKey(planKey)) return "Plano desconhecido.";
  if (method === "pix" && planKey === "starter") return "PIX não está disponível no plano starter.";
  return null;
}

export async function assertCheckoutAllowed(input: { planKey: string; method: CheckoutMethod }) {
  const policy = checkoutPolicyError(input.planKey, input.method);
  if (policy) throw new BillingConfigError(policy);
  if (!isPlanKey(input.planKey)) throw new BillingConfigError("Plano desconhecido.");

  const rows = await listIntegrationSelections("payments");
  const enabled = resolveEnabledPaymentProviders({ selections: rows }).ids;
  const need = input.method === "pix" ? "stripe_pix" : "stripe";
  if (!enabled.includes(need)) {
    throw new BillingConfigError(
      input.method === "pix"
        ? "PIX não está ligado neste deploy. Ative Stripe PIX em /platform e configure os prices no env."
        : "Stripe (cartão) não está ligado neste deploy.",
    );
  }

  const price = stripePriceId(input.planKey, input.method);
  if (!price) {
    throw new BillingConfigError(
      `Price Stripe ausente (${input.method === "pix" ? "STRIPE_PRICE_" + input.planKey.toUpperCase() + "_PIX" : "STRIPE_PRICE_" + input.planKey.toUpperCase()}).`,
    );
  }
  return { planKey: input.planKey, price };
}

export async function createOrgCheckout(input: OrgCheckoutInput) {
  const { planKey, price } = await assertCheckoutAllowed(input);
  const customer = await ensureStripeCustomer(input.organizationId, input.userEmail);
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const metadata = createBillingMetadata({
    appId: process.env.APP_ID?.trim() || "basesaas",
    userId: input.userId,
    billingSubjectId: input.organizationId,
    extras: { plan_key: planKey, method: input.method },
  });

  const session =
    input.method === "pix"
      ? await getStripe().checkout.sessions.create({
          mode: "payment",
          customer,
          client_reference_id: input.userId,
          payment_method_types: ["pix"],
          line_items: [{ price, quantity: 1 }],
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          success_url: `${appUrl}/app/settings/billing?checkout=success`,
          cancel_url: `${appUrl}/app/settings/billing?checkout=cancel`,
          metadata,
          payment_intent_data: { metadata },
        })
      : await getStripe().checkout.sessions.create({
          mode: "subscription",
          customer,
          client_reference_id: input.userId,
          payment_method_types: ["card"],
          line_items: [{ price, quantity: 1 }],
          success_url: `${appUrl}/app/settings/billing?checkout=success`,
          cancel_url: `${appUrl}/app/settings/billing?checkout=cancel`,
          metadata,
          subscription_data: { metadata },
        });

  if (!session.url) throw new BillingConfigError("A Stripe não devolveu a URL de checkout.");
  return { url: session.url };
}

export async function createBillingPortalSession(
  _organizationId: string,
  stripeCustomerId: string | null,
  stripeSubscriptionId: string | null,
) {
  if (!stripeCustomerId) {
    throw new BillingConfigError("Portal indisponível até o primeiro checkout (sem Customer Stripe).");
  }
  if (!stripeSubscriptionId) {
    throw new BillingConfigError("Plano PIX não é gerenciado no portal; pague de novo no vencimento ou mude para cartão.");
  }
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const portal = await getStripe().billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${appUrl}/app/settings/billing`,
  });
  if (!portal.url) throw new BillingConfigError("A Stripe não devolveu a URL do portal.");
  return { url: portal.url };
}
