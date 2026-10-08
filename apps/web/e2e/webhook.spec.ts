import { expect, test } from "@playwright/test";

test("unsigned webhook is rejected", async ({ request }) => {
  const response = await request.post("/api/stripe/webhook", {
    headers: { "content-type": "application/json" },
    data: JSON.stringify({
      id: "evt_forged",
      type: "checkout.session.completed",
      data: { object: { metadata: { billing_subject_id: "00000000-0000-4000-8000-000000000000" } } },
    }),
  });
  expect(response.status()).toBe(400);
});

test("evt_test_ without subject is received outside production", async ({ request }) => {
  const response = await request.post("/api/stripe/webhook", {
    headers: { "content-type": "application/json" },
    data: JSON.stringify({
      id: `evt_test_${Date.now()}`,
      type: "checkout.session.completed",
      data: { object: { metadata: {} } },
    }),
  });
  expect(response.status()).toBe(200);
  await expect(response.json()).resolves.toMatchObject({ received: true });
});
