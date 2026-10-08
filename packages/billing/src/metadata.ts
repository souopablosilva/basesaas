const FORBIDDEN = /email|e-mail|name|nome|cpf|cnpj|card|cartao|sk_|whsec_|password|secret|token/i;
const LOCKED = new Set(["app_id", "user_id", "billing_subject_id", "contract_version"]);

export function createBillingMetadata(input: {
  appId: string;
  userId: string;
  billingSubjectId: string;
  extras?: Record<string, string>;
}): Record<string, string> {
  const extras: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.extras ?? {})) {
    if (LOCKED.has(key) || FORBIDDEN.test(key) || FORBIDDEN.test(value)) continue;
    extras[key] = value;
  }
  return {
    ...extras,
    app_id: input.appId,
    user_id: input.userId,
    billing_subject_id: input.billingSubjectId,
    contract_version: "1",
  };
}

export function billingSubjectIdFromObject(object: Record<string, unknown> | null | undefined): string | null {
  if (!object) return null;
  const direct = metadataValue(object.metadata, "billing_subject_id");
  if (direct) return direct;
  const nested = object.subscription_details;
  if (nested && typeof nested === "object") {
    const fromSub = metadataValue((nested as { metadata?: unknown }).metadata, "billing_subject_id");
    if (fromSub) return fromSub;
  }
  return null;
}

function metadataValue(metadata: unknown, key: string) {
  if (!metadata || typeof metadata !== "object") return null;
  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
