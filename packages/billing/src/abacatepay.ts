import { BillingConfigError } from "./errors";
import type { OrgCheckoutInput } from "./checkout";

export async function createAbacatePayCheckout(_input: OrgCheckoutInput): Promise<{ url: string }> {
  throw new BillingConfigError("AbacatePay ainda não foi implementado.");
}
