import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWebhookEvent, WebhookSignatureError } from "./verify";

const payload = JSON.stringify({
  id: "evt_live_1",
  type: "checkout.session.completed",
  data: { object: { metadata: { billing_subject_id: "org-1" } } },
});

function sign(body: string, secret: string, timestamp = Math.floor(Date.now() / 1000)) {
  const v1 = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return { header: `t=${timestamp},v1=${v1}`, timestamp };
}

describe("verifyWebhookEvent", () => {
  it("accepts a valid Stripe signature", () => {
    const { header } = sign(payload, "whsec_test");
    const result = verifyWebhookEvent(payload, header, "whsec_test", { NODE_ENV: "production" });
    expect(result.event.id).toBe("evt_live_1");
  });

  it("rejects a bad signature", () => {
    const { header } = sign(payload, "whsec_test");
    expect(() => verifyWebhookEvent(payload, header, "whsec_other", { NODE_ENV: "production" })).toThrow(
      WebhookSignatureError,
    );
  });

  it("allows evt_test_ fixtures outside production", () => {
    const body = JSON.stringify({
      id: "evt_test_replay",
      type: "invoice.paid",
      data: { object: { metadata: { billing_subject_id: "org-1" } } },
    });
    const result = verifyWebhookEvent(body, undefined, "", { NODE_ENV: "test" });
    expect(result.verified).toBe(true);
    expect(result.event.id).toBe("evt_test_replay");
  });

  it("rejects unsigned events in production", () => {
    expect(() => verifyWebhookEvent(payload, undefined, "", { NODE_ENV: "production" })).toThrow(WebhookSignatureError);
  });
});
