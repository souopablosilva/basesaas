import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  listPaymentProviders,
  resolveEnabledPaymentProviders,
  type PaymentProviderId,
} from "@saas/billing";
import { listIntegrationSelections, setIntegrationEnabled } from "@saas/db";
import { listEmailProviders, resolveEmailProvider, type EmailProviderId } from "@saas/email";
import { platformProcedure, router } from "./trpc";

export const INTEGRATION_CAPABILITIES = [
  {
    id: "email",
    label: "E-mail transacional",
    description: "Um transporte por vez. Convites, verificação, magic link e recibos.",
    selection: "single",
  },
  {
    id: "payments",
    label: "Pagamentos",
    description: "Vários ao mesmo tempo. Cartão, PIX e outro PSP podem coexistir neste clone.",
    selection: "multiple",
  },
] as const;

export type IntegrationCapabilityId = (typeof INTEGRATION_CAPABILITIES)[number]["id"];

const capabilityId = z.enum([INTEGRATION_CAPABILITIES[0].id, INTEGRATION_CAPABILITIES[1].id]);

function describeSource(source: "platform" | "env" | "default", selection: "single" | "multiple") {
  if (source === "platform") return selection === "multiple" ? "Escolhas salvas no painel" : "Escolha salva no painel";
  if (source === "env") return "Flags do env";
  return selection === "multiple" ? "Nenhum conectado" : "Padrão do catálogo";
}

function unavailableMessage(rows: { providerId: string; enabled: boolean }[], selectableIds: Set<string>) {
  const missing = rows.filter((row) => row.enabled && !selectableIds.has(row.providerId)).map((row) => row.providerId);
  if (missing.length === 0) return null;
  return `Salvo no painel, indisponível neste env: ${missing.join(", ")}. Configure as variáveis ou desmarque.`;
}

export const integrationsRouter = router({
  list: platformProcedure.query(async () => {
    const env = process.env;
    const emailRows = await listIntegrationSelections("email");
    const paymentRows = await listIntegrationSelections("payments");
    const emailProviders = listEmailProviders(env);
    const paymentProviders = listPaymentProviders(env);
    const emailResolved = resolveEmailProvider({
      env,
      platformPreference: emailRows.find((row) => row.enabled)?.providerId ?? null,
    });
    const paymentResolved = resolveEnabledPaymentProviders({ env, selections: paymentRows });

    return {
      capabilities: [
        {
          ...INTEGRATION_CAPABILITIES[0],
          activeProviderIds: [emailResolved.id],
          activeSource: emailResolved.source,
          activeSourceLabel: describeSource(emailResolved.source, "single"),
          warning: unavailableMessage(emailRows, new Set(emailProviders.filter((item) => item.selectable).map((item) => item.id))),
          providers: emailProviders.map((provider) => ({
            ...provider,
            enabled: provider.id === emailResolved.id,
          })),
        },
        {
          ...INTEGRATION_CAPABILITIES[1],
          activeProviderIds: paymentResolved.ids,
          activeSource: paymentResolved.source,
          activeSourceLabel: describeSource(paymentResolved.source, "multiple"),
          warning: unavailableMessage(
            paymentRows,
            new Set(paymentProviders.filter((item) => item.selectable).map((item) => item.id)),
          ),
          providers: paymentProviders.map((provider) => ({
            ...provider,
            enabled: paymentResolved.ids.includes(provider.id),
          })),
        },
      ],
    };
  }),
  set: platformProcedure
    .input(
      z.object({
        capability: capabilityId,
        providerId: z.string().min(1).max(64),
        enabled: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const capability = INTEGRATION_CAPABILITIES.find((item) => item.id === input.capability);
      if (!capability) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Capacidade desconhecida." });
      }

      const catalog =
        input.capability === "email" ? listEmailProviders() : listPaymentProviders();
      const provider = catalog.find((item) => item.id === input.providerId);
      if (!provider) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Provedor fora do catálogo desta capacidade." });
      }
      if (input.enabled && !provider.selectable) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: provider.implemented
            ? `O provedor ${input.providerId} não está configurado no env.`
            : `O provedor ${input.providerId} ainda não foi implementado.`,
        });
      }
      if (capability.selection === "single" && !input.enabled) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "O transporte de e-mail precisa de um provedor ativo. Escolha outro em vez de desligar este.",
        });
      }

      await setIntegrationEnabled({
        capability: input.capability,
        providerId: input.providerId as EmailProviderId | PaymentProviderId,
        enabled: input.enabled,
        exclusive: capability.selection === "single",
        updatedByUserId: ctx.user.id,
      });
      return { ok: true as const };
    }),
});
