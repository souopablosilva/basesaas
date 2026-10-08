import { createHmac, timingSafeEqual } from "node:crypto";

export class WebhookSignatureError extends Error {
  constructor(message = "Assinatura de webhook inválida.") {
    super(message);
    this.name = "WebhookSignatureError";
  }
}

export type StripeLikeEvent = {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
};

/**
 * Verify before any product logic. Test fixtures `evt_test_` skip HMAC outside production.
 * Stripe's constructEvent is used when a secret and signature are present.
 */
export function verifyWebhookEvent(
  rawBody: Buffer | string,
  signature: string | undefined,
  secret: string,
  env: NodeJS.ProcessEnv = process.env,
): { verified: true; event: StripeLikeEvent } {
  const payload = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
  if (!payload) throw new WebhookSignatureError("Corpo de webhook vazio.");

  if (signature && secret) {
    const event = constructStripeEvent(payload, signature, secret);
    return { verified: true, event };
  }

  if (env.NODE_ENV === "production") {
    throw new WebhookSignatureError("STRIPE_WEBHOOK_SECRET e Stripe-Signature são obrigatórios em produção.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    throw new WebhookSignatureError("JSON de webhook inválido.");
  }
  const event = parsed as StripeLikeEvent;
  if (typeof event?.id === "string" && event.id.startsWith("evt_test_") && typeof event.type === "string") {
    return { verified: true, event };
  }
  throw new WebhookSignatureError("Assinatura ausente.");
}

function constructStripeEvent(payload: string, header: string, secret: string): StripeLikeEvent {
  const parts = Object.fromEntries(
    header.split(",").map((item) => {
      const [key, ...rest] = item.split("=");
      return [key?.trim(), rest.join("=")];
    }),
  );
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) throw new WebhookSignatureError();
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(Number(timestamp)) || age > 60 * 5) throw new WebhookSignatureError("Timestamp de webhook expirado.");
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(signature, "hex");
  if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
    throw new WebhookSignatureError();
  }
  const event = JSON.parse(payload) as StripeLikeEvent;
  if (!event?.id || !event.type) throw new WebhookSignatureError("Evento Stripe malformado.");
  return event;
}
