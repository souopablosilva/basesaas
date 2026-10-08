import { describe, expect, it } from "vitest";
import { billingSubjectIdFromObject, createBillingMetadata } from "./metadata";

describe("createBillingMetadata", () => {
  it("locks kit keys last so extras cannot overwrite the subject", () => {
    const meta = createBillingMetadata({
      appId: "basesaas",
      userId: "user-1",
      billingSubjectId: "org-1",
      extras: { plan_key: "growth", billing_subject_id: "attacker", app_id: "other" },
    });
    expect(meta.billing_subject_id).toBe("org-1");
    expect(meta.app_id).toBe("basesaas");
    expect(meta.user_id).toBe("user-1");
    expect(meta.contract_version).toBe("1");
    expect(meta.plan_key).toBe("growth");
  });

  it("drops PII and secret-like extras", () => {
    const meta = createBillingMetadata({
      appId: "basesaas",
      userId: "user-1",
      billingSubjectId: "org-1",
      extras: { email: "a@b.com", customer_name: "Pablo", plan_key: "growth" },
    });
    expect(meta).not.toHaveProperty("email");
    expect(meta).not.toHaveProperty("customer_name");
    expect(meta.plan_key).toBe("growth");
  });
});

describe("billingSubjectIdFromObject", () => {
  it("reads nested subscription_details metadata", () => {
    expect(
      billingSubjectIdFromObject({
        metadata: {},
        subscription_details: { metadata: { billing_subject_id: "org-9" } },
      }),
    ).toBe("org-9");
  });
});
