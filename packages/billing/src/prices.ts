import type { PlanKey } from "./plans";

export type CheckoutMethod = "card" | "pix";

export function stripePriceEnvName(planKey: PlanKey, method: CheckoutMethod) {
  const plan = planKey.toUpperCase();
  return method === "pix" ? `STRIPE_PRICE_${plan}_PIX` : `STRIPE_PRICE_${plan}`;
}

export function stripePriceId(planKey: PlanKey, method: CheckoutMethod, env: NodeJS.ProcessEnv = process.env) {
  return env[stripePriceEnvName(planKey, method)]?.trim() || "";
}
