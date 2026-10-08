import { describe, expect, it } from "vitest";
import { createAbacatePayCheckout } from "./abacatepay";
import { BillingConfigError } from "./errors";

describe("AbacatePay stub", () => {
  it("throws not implemented", async () => {
    await expect(
      createAbacatePayCheckout({
        organizationId: "org",
        userId: "user",
        planKey: "growth",
        method: "pix",
      }),
    ).rejects.toBeInstanceOf(BillingConfigError);
  });
});
