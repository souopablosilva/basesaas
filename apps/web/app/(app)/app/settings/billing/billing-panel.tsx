"use client";

import { trpc } from "@/lib/trpc";
import { useState } from "react";

export function BillingPanel() {
  const summary = trpc.billing.summary.useQuery();
  const checkout = trpc.billing.checkout.useMutation();
  const portal = trpc.billing.portal.useMutation();
  const [error, setError] = useState<string | null>(null);

  async function go(planKey: "starter" | "growth" | "scale", method: "card" | "pix") {
    setError(null);
    try {
      const result = await checkout.mutateAsync({ planKey, method });
      window.location.assign(result.url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível abrir o checkout.");
    }
  }

  async function openPortal() {
    setError(null);
    try {
      const result = await portal.mutateAsync();
      window.location.assign(result.url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível abrir o portal.");
    }
  }

  if (summary.isLoading) return <p>Carregando plano…</p>;
  if (summary.error) return <p className="error">{summary.error.message}</p>;
  const data = summary.data;
  if (!data) return null;

  return (
    <div className="stack">
      <p>
        Plano <strong>{data.planKey}</strong> ({data.effectiveStatus}). Notas {data.notes.used}/{data.notes.limit} ·
        equipe {data.members.used}/{data.members.limit}.
      </p>
      {data.canManage ? (
        <>
          <h2>Assinar</h2>
          <p className="muted">Cartão é assinatura mensal. PIX é 1 ano à vista em growth/scale.</p>
          <div className="row">
            {data.methods.card ? (
              <>
                <button type="button" className="ghost" onClick={() => void go("growth", "card")} disabled={checkout.isPending}>
                  Growth no cartão
                </button>
                <button type="button" className="ghost" onClick={() => void go("scale", "card")} disabled={checkout.isPending}>
                  Scale no cartão
                </button>
              </>
            ) : (
              <p className="muted">Cartão Stripe não está ligado neste env.</p>
            )}
          </div>
          <div className="row">
            {data.methods.pix ? (
              <>
                <button type="button" className="ghost" onClick={() => void go("growth", "pix")} disabled={checkout.isPending}>
                  Growth 1 ano no PIX
                </button>
                <button type="button" className="ghost" onClick={() => void go("scale", "pix")} disabled={checkout.isPending}>
                  Scale 1 ano no PIX
                </button>
              </>
            ) : (
              <p className="muted">PIX não está ligado. Ative Stripe PIX em /admin e os prices one-shot no env.</p>
            )}
          </div>
          <h2>Portal</h2>
          <button type="button" onClick={() => void openPortal()} disabled={portal.isPending}>
            Gerenciar pagamento
          </button>
        </>
      ) : (
        <p className="muted">Só proprietário, admin e financeiro alteram o plano.</p>
      )}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
