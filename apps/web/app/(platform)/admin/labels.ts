export const BILLING_LABELS: Record<string, string> = {
  trial: "Em teste",
  trialing: "Em teste",
  active: "Ativo",
  past_due: "Em atraso",
  canceled: "Cancelado",
  unpaid: "Não pago",
  suspended: "Suspenso",
};

export const PLAN_LABELS: Record<string, string> = {
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
};

export function billingLabel(status: string | null | undefined) {
  if (!status) return "Sem cobrança";
  return BILLING_LABELS[status] ?? status;
}

export function planLabel(planKey: string | null | undefined) {
  if (!planKey) return "—";
  return PLAN_LABELS[planKey] ?? planKey;
}

export function formatWhen(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
