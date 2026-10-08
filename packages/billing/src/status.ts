export const BILLING_STATUSES = ["trial", "active", "past_due", "canceled", "suspended"] as const;
export type BillingStatus = (typeof BILLING_STATUSES)[number];

export type BillingRow = {
  status: string;
  trialEndsAt: Date | null;
  stripeSubscriptionId: string | null;
  currentPeriodEndsAt: Date | null;
};

export function isBillingStatus(value: string): value is BillingStatus {
  return (BILLING_STATUSES as readonly string[]).includes(value);
}

/** Request-time status. D22: trial with a null period must not match the PIX expiry branch. */
export function effectiveBillingStatus(row: BillingRow, now = new Date()): BillingStatus {
  if (row.status === "suspended") return "suspended";
  if (row.status === "trial" && row.trialEndsAt != null && row.trialEndsAt <= now) return "past_due";
  if (row.stripeSubscriptionId == null && row.currentPeriodEndsAt != null && row.currentPeriodEndsAt <= now) {
    return "past_due";
  }
  return isBillingStatus(row.status) ? row.status : "trial";
}

export function canWriteOnPlan(status: BillingStatus) {
  return status === "trial" || status === "active";
}

export function periodKey(now = new Date(), timeZone = "America/Sao_Paulo") {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
}
