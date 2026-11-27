import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  BillingConfigError,
  countMembersAndPendingInvites,
  countNotes,
  createBillingPortalSession,
  createOrgCheckout,
  formatPlanPrice,
  getOrganizationBilling,
  getOrganizationEntitlementValues,
  listPaymentProviders,
  PLAN_DEFINITIONS,
  PLAN_ENTITLEMENTS,
  PLAN_KEYS,
  resolveEnabledPaymentProviders,
} from "@saas/billing";
import { captureEvent } from "@saas/security";
import { canManageBilling } from "@saas/auth/permissions";
import { publicProcedure, router, tenantProcedure } from "./trpc";
import { listIntegrationSelections } from "@saas/db";

function requireBillingManage(role: string | null | undefined) {
  if (!canManageBilling(role)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Só proprietário, admin e financeiro gerenciam a cobrança." });
  }
}

function rethrowBilling(error: unknown): never {
  if (error instanceof BillingConfigError) {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: error.message });
  }
  throw error;
}

async function enabledPaymentMethods() {
  try {
    const rows = await listIntegrationSelections("payments");
    return resolveEnabledPaymentProviders({ selections: rows }).ids;
  } catch {
    return resolveEnabledPaymentProviders({ selections: null }).ids;
  }
}

export const billingRouter = router({
  catalog: publicProcedure.query(async () => {
    const enabled = await enabledPaymentMethods();
    const catalog = listPaymentProviders();
    return {
      methods: {
        card: enabled.includes("stripe") && Boolean(catalog.find((item) => item.id === "stripe")?.selectable),
        pix: enabled.includes("stripe_pix") && Boolean(catalog.find((item) => item.id === "stripe_pix")?.selectable),
      },
      plans: PLAN_KEYS.map((key) => ({
        key,
        name: PLAN_DEFINITIONS[key].name,
        priceLabel: formatPlanPrice(PLAN_DEFINITIONS[key].priceCents),
        interval: key === "starter" ? null : "mês",
        entitlements: PLAN_ENTITLEMENTS[key],
      })),
    };
  }),
  summary: tenantProcedure.query(async ({ ctx }) => {
    const [billing, values, notesUsed, membersUsed, paymentRows] = await Promise.all([
      getOrganizationBilling(ctx.organizationId),
      getOrganizationEntitlementValues(ctx.organizationId),
      countNotes(ctx.organizationId),
      countMembersAndPendingInvites(ctx.organizationId),
      listIntegrationSelections("payments"),
    ]);
    const enabled = resolveEnabledPaymentProviders({ selections: paymentRows }).ids;
    const catalog = listPaymentProviders();
    return {
      planKey: billing.planKey,
      status: billing.status,
      effectiveStatus: ctx.effectiveStatus,
      trialEndsAt: billing.trialEndsAt,
      currentPeriodEndsAt: billing.currentPeriodEndsAt,
      hasStripeCustomer: Boolean(billing.stripeCustomerId),
      hasSubscription: Boolean(billing.stripeSubscriptionId),
      canManage:
        !ctx.supportReadOnly &&
        canManageBilling(ctx.membership?.role),
      methods: {
        card: enabled.includes("stripe") && catalog.find((item) => item.id === "stripe")?.selectable === true,
        pix: enabled.includes("stripe_pix") && catalog.find((item) => item.id === "stripe_pix")?.selectable === true,
      },
      notes: { used: notesUsed, limit: values["limit.notes"] },
      members: { used: membersUsed, limit: values["limit.members"] },
    };
  }),
  checkout: tenantProcedure
    .input(
      z.object({
        planKey: z.enum(PLAN_KEYS),
        method: z.enum(["card", "pix"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      requireBillingManage(ctx.membership?.role);
      try {
        const session = await createOrgCheckout({
          organizationId: ctx.organizationId,
          userId: ctx.user.id,
          userEmail: ctx.user.email,
          planKey: input.planKey,
          method: input.method,
        });
        captureEvent("checkout_started", { planKey: input.planKey, method: input.method });
        return session;
      } catch (error) {
        rethrowBilling(error);
      }
    }),
  portal: tenantProcedure.mutation(async ({ ctx }) => {
    requireBillingManage(ctx.membership?.role);
    const billing = await getOrganizationBilling(ctx.organizationId);
    try {
      return await createBillingPortalSession(
        ctx.organizationId,
        billing.stripeCustomerId,
        billing.stripeSubscriptionId,
      );
    } catch (error) {
      rethrowBilling(error);
    }
  }),
});
