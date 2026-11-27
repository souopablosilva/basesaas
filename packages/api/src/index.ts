import { billingRouter } from "./billing";
import { platformRouter } from "./platform";
import { privacyRouter } from "./privacy";
import { tenantRouter } from "./tenant";
import { publicProcedure, router } from "./trpc";

export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true as const })),
  billing: billingRouter,
  tenant: tenantRouter,
  privacy: privacyRouter,
  platform: platformRouter,
});

export type AppRouter = typeof appRouter;
export { createTRPCContext, resolveAppGate, resolvePlatformGate } from "./context";
export { publicProcedure, router, tenantProcedure, tenantWriteProcedure, platformProcedure } from "./trpc";
