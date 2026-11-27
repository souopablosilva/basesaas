export const ENTITLEMENT_CATALOG = [
  { key: "limit.members", valueType: "quantity", defaultValue: "3" },
  { key: "quota.emails", valueType: "quota", defaultValue: "100" },
] as const;

export type FeatureKey = (typeof ENTITLEMENT_CATALOG)[number]["key"];
// "boolean" fica no union mesmo sem entrada no catálogo: flags `module.*` de domínios futuros usam.
export type FeatureValueType = "boolean" | "quantity" | "quota";

export const PLAN_KEYS = ["starter", "growth", "scale"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];

export const PLAN_DEFINITIONS: Record<PlanKey, { name: string; priceCents: number }> = {
  starter: { name: "Starter", priceCents: 0 },
  growth: { name: "Growth", priceCents: 9900 },
  scale: { name: "Scale", priceCents: 19900 },
};

export const PLAN_ENTITLEMENTS = {
  starter: { "limit.members": 3, "quota.emails": 100 },
  growth: { "limit.members": 10, "quota.emails": 1000 },
  scale: { "limit.members": 50, "quota.emails": 10_000 },
} as const;

export type EntitlementValues = {
  "limit.members": number;
  "quota.emails": number;
};

export function catalogValueType(key: string): FeatureValueType | undefined {
  return ENTITLEMENT_CATALOG.find((item) => item.key === key)?.valueType;
}

export function parseEntitlementValue(key: string, raw: string): boolean | number | string {
  const type = catalogValueType(key);
  if (type === "boolean") return raw === "true";
  if (type === "quantity" || type === "quota") {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : raw;
  }
  return raw;
}

export function formatPlanPrice(cents: number) {
  if (cents === 0) return "Grátis";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function valuesFromPlan(planKey: PlanKey): EntitlementValues {
  const plan = PLAN_ENTITLEMENTS[planKey];
  return {
    "limit.members": plan["limit.members"],
    "quota.emails": plan["quota.emails"],
  };
}
