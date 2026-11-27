"use client";

import { trpc } from "@/lib/trpc";
import { useState } from "react";

type PlanDraft = {
  name: string;
  price: string;
  members: string;
  emails: string;
  active: boolean;
};

function toCents(value: string) {
  const normalized = value.trim().replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
}

function fromCents(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function PlanForm({
  plan,
  onSaved,
}: {
  plan: {
    key: "starter" | "growth" | "scale";
    name: string;
    priceCents: number;
    entitlements: { "limit.members": number; "quota.emails": number };
    active: boolean;
  };
  onSaved: () => void;
}) {
  const update = trpc.platform.updatePlan.useMutation();
  const [draft, setDraft] = useState<PlanDraft>({
    name: plan.name,
    price: fromCents(plan.priceCents),
    members: String(plan.entitlements["limit.members"]),
    emails: String(plan.entitlements["quota.emails"]),
    active: plan.active,
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function set(field: keyof PlanDraft, value: string | boolean) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const priceCents = toCents(draft.price);
    const members = Number(draft.members);
    const emails = Number(draft.emails);
    if (priceCents === null || priceCents < 0) {
      setError("Preço inválido. Use o formato 99,00.");
      return;
    }
    if (!Number.isInteger(members) || members < 1 || !Number.isInteger(emails) || emails < 0) {
      setError("Limites precisam ser números inteiros.");
      return;
    }
    try {
      await update.mutateAsync({ key: plan.key, name: draft.name.trim(), priceCents, members, emails, active: draft.active });
      setNotice("Plano salvo. A página pública de planos já mostra o novo valor.");
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar.");
    }
  }

  return (
    <form className="plan stack" onSubmit={(event) => void onSubmit(event)}>
      <h3>
        {plan.key} {plan.active ? "" : "· oculto"}
      </h3>
      <label>
        Nome exibido
        <input value={draft.name} maxLength={80} onChange={(event) => set("name", event.target.value)} />
      </label>
      <label>
        Preço mensal (R$)
        <input
          inputMode="decimal"
          value={draft.price}
          onChange={(event) => set("price", event.target.value)}
        />
      </label>
      <label>
        Pessoas na equipe
        <input inputMode="numeric" value={draft.members} onChange={(event) => set("members", event.target.value)} />
      </label>
      <label>
        E-mails por mês
        <input inputMode="numeric" value={draft.emails} onChange={(event) => set("emails", event.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={draft.active} onChange={(event) => set("active", event.target.checked)} />
        <span>Visível na página pública de planos</span>
      </label>
      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="muted">{notice}</p> : null}
      <button type="submit" disabled={update.isPending}>
        {update.isPending ? "Salvando…" : "Salvar"}
      </button>
    </form>
  );
}

export function PlansPanel() {
  const plans = trpc.platform.plans.useQuery();
  if (plans.isLoading) return <p>Carregando planos…</p>;
  if (plans.error) return <p className="error">{plans.error.message}</p>;
  return (
    <div className="stack">
      <p className="muted">
        O preço aqui é o valor exibido na página pública. O valor cobrado de verdade vem do Price configurado na
        Stripe (env <code>STRIPE_PRICE_*</code>) — mantenha os dois em sincronia.
      </p>
      <div className="plans">
        {(plans.data ?? []).map((plan) => (
          <PlanForm key={plan.key} plan={plan} onSaved={() => void plans.refetch()} />
        ))}
      </div>
    </div>
  );
}
