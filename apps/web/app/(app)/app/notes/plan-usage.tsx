"use client";

import { trpc } from "@/lib/trpc";

export function PlanUsage() {
  const summary = trpc.billing.summary.useQuery();
  if (!summary.data) return null;
  const { planKey, effectiveStatus, notes, members, trialEndsAt } = summary.data;
  const trial =
    effectiveStatus === "trial" && trialEndsAt
      ? ` · trial até ${new Date(trialEndsAt).toLocaleDateString("pt-BR")}`
      : "";
  return (
    <p className="usage">
      Plano {planKey} ({effectiveStatus}){trial}. Notas {notes.used}/{notes.limit} · membros {members.used}/
      {members.limit}.
    </p>
  );
}