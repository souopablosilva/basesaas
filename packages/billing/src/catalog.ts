export const PAYMENT_PROVIDER_IDS = ["stripe", "stripe_pix", "abacatepay"] as const;

export type PaymentProviderId = (typeof PAYMENT_PROVIDER_IDS)[number];

export type PaymentProviderStatus = {
  id: PaymentProviderId;
  label: string;
  envHint: string;
  configured: boolean;
  implemented: boolean;
  selectable: boolean;
};

export type PaymentProviderResolution = {
  ids: PaymentProviderId[];
  source: "platform" | "env" | "default";
};

export function isPaymentProviderId(value: string | null | undefined): value is PaymentProviderId {
  return Boolean(value && (PAYMENT_PROVIDER_IDS as readonly string[]).includes(value));
}

function envOn(name: string, env: NodeJS.ProcessEnv) {
  const raw = env[name]?.trim().toLowerCase();
  return raw === "true" || raw === "1";
}

export function listPaymentProviders(env: NodeJS.ProcessEnv = process.env): PaymentProviderStatus[] {
  const stripeKey = Boolean(env.STRIPE_SECRET_KEY?.trim());
  const pixPrices = Boolean(env.STRIPE_PRICE_GROWTH_PIX?.trim() && env.STRIPE_PRICE_SCALE_PIX?.trim());
  const abacate = Boolean(env.ABACATEPAY_API_KEY?.trim());

  return [
    {
      id: "stripe",
      label: "Stripe (cartão)",
      envHint: "STRIPE_SECRET_KEY",
      configured: stripeKey,
      implemented: true,
      selectable: stripeKey,
    },
    {
      id: "stripe_pix",
      label: "Stripe PIX",
      envHint: "STRIPE_SECRET_KEY + STRIPE_PRICE_GROWTH_PIX + STRIPE_PRICE_SCALE_PIX",
      configured: stripeKey && pixPrices,
      implemented: true,
      selectable: stripeKey && pixPrices,
    },
    {
      id: "abacatepay",
      label: "AbacatePay",
      envHint: "ABACATEPAY_API_KEY",
      configured: abacate,
      implemented: false,
      selectable: false,
    },
  ];
}

/**
 * Several payment providers can be on at once (card + PIX + another PSP).
 * Platform rows win when any exist; otherwise env flags. Secrets stay in env.
 */
export function resolveEnabledPaymentProviders(input: {
  env?: NodeJS.ProcessEnv;
  selections?: { providerId: string; enabled: boolean }[] | null;
}): PaymentProviderResolution {
  const env = input.env ?? process.env;
  const catalog = listPaymentProviders(env);
  const selectable = new Set(catalog.filter((item) => item.selectable).map((item) => item.id));

  if (input.selections && input.selections.length > 0) {
    const ids = input.selections
      .filter((row) => row.enabled && isPaymentProviderId(row.providerId) && selectable.has(row.providerId))
      .map((row) => row.providerId as PaymentProviderId);
    return { ids, source: "platform" };
  }

  const ids: PaymentProviderId[] = [];
  if (selectable.has("stripe")) ids.push("stripe");
  if (selectable.has("stripe_pix") && envOn("STRIPE_PIX_ENABLED", env)) ids.push("stripe_pix");
  return { ids, source: ids.length ? "env" : "default" };
}
