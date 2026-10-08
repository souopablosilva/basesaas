import { hashPayload, processBillingEvent, verifyWebhookEvent, WebhookSignatureError } from "@saas/billing";
import { captureEvent, captureException } from "@saas/security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rawBody = Buffer.from(await request.arrayBuffer());
  const signature = request.headers.get("stripe-signature") ?? undefined;
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";

  try {
    const { event } = verifyWebhookEvent(rawBody, signature, secret);
    const result = await processBillingEvent(event, hashPayload(rawBody));
    if (result.status === "processed") {
      captureEvent("checkout_completed", { organizationId: result.organizationId ?? "" });
    }
    return Response.json({ received: true });
  } catch (error) {
    if (error instanceof WebhookSignatureError) {
      return new Response(error.message, { status: 400 });
    }
    captureException(error, { area: "stripe.webhook" });
    console.error("[stripe.webhook]", error instanceof Error ? error.message : error);
    return new Response("webhook error", { status: 500 });
  }
}
