import Stripe from "stripe";
import { BillingConfigError } from "./errors";

let cached: { key: string; client: Stripe } | undefined;

export function getStripe(env: NodeJS.ProcessEnv = process.env) {
  const key = env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new BillingConfigError("STRIPE_SECRET_KEY não está configurada neste deploy.");
  }
  if (!cached || cached.key !== key) {
    cached = { key, client: new Stripe(key) };
  }
  return cached.client;
}

export function resetStripeClient() {
  cached = undefined;
}
