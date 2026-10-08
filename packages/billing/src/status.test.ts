import { describe, expect, it } from "vitest";
import { effectiveBillingStatus, periodKey } from "./status";

const trial = {
  status: "trial" as const,
  trialEndsAt: new Date("2026-12-01T00:00:00.000Z"),
  stripeSubscriptionId: null,
  currentPeriodEndsAt: null,
};

describe("effectiveBillingStatus", () => {
  it("keeps a fresh trial when the PIX period is null (D22)", () => {
    expect(effectiveBillingStatus(trial, new Date("2026-09-11T00:00:00.000Z"))).toBe("trial");
  });

  it("flips an expired trial to past_due", () => {
    expect(
      effectiveBillingStatus(
        { ...trial, trialEndsAt: new Date("2026-01-01T00:00:00.000Z") },
        new Date("2026-09-11T00:00:00.000Z"),
      ),
    ).toBe("past_due");
  });

  it("treats a PIX grant with a past period as past_due", () => {
    expect(
      effectiveBillingStatus(
        {
          status: "active",
          trialEndsAt: null,
          stripeSubscriptionId: null,
          currentPeriodEndsAt: new Date("2026-01-01T00:00:00.000Z"),
        },
        new Date("2026-09-11T00:00:00.000Z"),
      ),
    ).toBe("past_due");
  });

  it("keeps a PIX grant with a future period as active", () => {
    expect(
      effectiveBillingStatus(
        {
          status: "active",
          trialEndsAt: null,
          stripeSubscriptionId: null,
          currentPeriodEndsAt: new Date("2027-01-01T00:00:00.000Z"),
        },
        new Date("2026-09-11T00:00:00.000Z"),
      ),
    ).toBe("active");
  });

  it("does not use the PIX branch when a subscription id exists", () => {
    expect(
      effectiveBillingStatus(
        {
          status: "active",
          trialEndsAt: null,
          stripeSubscriptionId: "sub_1",
          currentPeriodEndsAt: new Date("2026-01-01T00:00:00.000Z"),
        },
        new Date("2026-09-11T00:00:00.000Z"),
      ),
    ).toBe("active");
  });

  it("returns suspended unchanged", () => {
    expect(
      effectiveBillingStatus({
        status: "suspended",
        trialEndsAt: null,
        stripeSubscriptionId: null,
        currentPeriodEndsAt: null,
      }),
    ).toBe("suspended");
  });
});

describe("periodKey", () => {
  it("uses America/Sao_Paulo so late-evening BRT stays in that month", () => {
    expect(periodKey(new Date("2026-09-06T02:00:00.000Z"))).toBe("2026-09");
  });
});
