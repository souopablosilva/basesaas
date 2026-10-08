import { TRPCError, initTRPC } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import superjson from "superjson";
import { canWriteOnPlan, getEffectiveBillingStatus } from "@saas/billing";
import { getDb } from "@saas/db";
import { members } from "@saas/db/schema";
import type { TrpcContext } from "./context";

type Membership = typeof members.$inferSelect;

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session || !ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
      user: ctx.user,
    },
  });
});

export const platformProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito à plataforma." });
  }
  return next({ ctx });
});

export const tenantProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.supportSession) {
    const organizationId = ctx.supportSession.organizationId;
    const activeId = ctx.session.session.activeOrganizationId;
    if (activeId && activeId !== organizationId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Acompanhamento restrito à conta selecionada." });
    }
    const effectiveStatus = await getEffectiveBillingStatus(organizationId);
    return next({
      ctx: {
        ...ctx,
        organizationId,
        membership: null as Membership | null,
        supportReadOnly: true,
        effectiveStatus,
      },
    });
  }

  const organizationId = ctx.session.session.activeOrganizationId;
  if (!organizationId) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Crie uma organização para continuar.",
    });
  }

  const [membership] = await getDb()
    .select()
    .from(members)
    .where(and(eq(members.organizationId, organizationId), eq(members.userId, ctx.user.id)))
    .limit(1);

  if (!membership) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Conta não autorizada." });
  }

  const effectiveStatus = await getEffectiveBillingStatus(organizationId);
  if (effectiveStatus === "suspended") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Organização suspensa." });
  }

  return next({
    ctx: {
      ...ctx,
      organizationId,
      membership: membership as Membership | null,
      supportReadOnly: false,
      effectiveStatus,
    },
  });
});

export const tenantWriteProcedure = tenantProcedure.use(({ ctx, next }) => {
  if (ctx.supportReadOnly) {
    throw new TRPCError({ code: "FORBIDDEN", message: "O acompanhamento permite apenas consulta." });
  }
  if (!ctx.membership) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Conta não autorizada." });
  }
  if (!canWriteOnPlan(ctx.effectiveStatus)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Atualize o plano para continuar." });
  }
  return next({ ctx: { ...ctx, membership: ctx.membership } });
});
