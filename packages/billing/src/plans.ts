export const ENTITLEMENT_CATALOG = [
  { key: "module.notes", valueType: "boolean", defaultValue: "true" },
  { key: "limit.members", valueType: "quantity", defaultValue: "3" },
  { key: "limit.notes", valueType: "quantity", defaultValue: "20" },
  { key: "quota.emails", valueType: "quota", defaultValue: "100" },
] as const;

export type FeatureKey = (typeof ENTITLEMENT_CATALOG)[number]["key"];
export type FeatureValueType = (typeof ENTITLEMENT_CATALOG)[number]["valueType"];

export const PLAN_KEYS = ["starter", "growth", "scale"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];

export const PLAN_DEFINITIONS: Record<PlanKey, { name: string; priceCents: number }> = {
  starter: { name: "Starter", priceCents: 0 },
  growth: { name: "Growth", priceCents: 9900 },
  scale: { name: "Scale", priceCents: 19900 },
};

export const PLAN_ENTITLEMENTS = {
  starter: { "module.notes": true, "limit.members": 3, "limit.notes": 20, "quota.emails": 100 },
  growth: { "module.notes": true, "limit.members": 10, "limit.notes": 200, "quota.emails": 1000 },
  scale: { "module.notes": true, "limit.members": 50, "limit.notes": 10_000, "quota.emails": 10_000 },
} as const;

export type EntitlementValues = {
  "module.notes": boolean;
  "limit.members": number;
  "limit.notes": number;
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
    "module.notes": plan["module.notes"],
    "limit.members": plan["limit.members"],
    "limit.notes": plan["limit.notes"],
    "quota.emails": plan["quota.emails"],
  };
}
