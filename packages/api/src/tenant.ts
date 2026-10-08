import { router, tenantProcedure } from "./trpc";

export const tenantRouter = router({
  context: tenantProcedure.query(({ ctx }) => ({
    organizationId: ctx.organizationId,
    supportReadOnly: ctx.supportReadOnly,
    role: ctx.membership?.role ?? null,
    effectiveStatus: ctx.effectiveStatus,
  })),
});
