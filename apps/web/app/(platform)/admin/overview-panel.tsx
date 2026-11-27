"use client";

import { trpc } from "@/lib/trpc";
import { billingLabel } from "./labels";

function Metric({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return (
    <article className="admin-stat">
      <p className="muted">{label}</p>
      <p className="metric-value">{value}</p>
      {detail ? <p className="admin-detail">{detail}</p> : null}
    </article>
  );
}

export function OverviewPanel() {
  const overview = trpc.platform.overview.useQuery();
  if (overview.isLoading) return <p className="muted">Carregando…</p>;
  if (overview.error) return <p className="error">{overview.error.message}</p>;
  const data = overview.data;
  if (!data) return null;

  return (
    <div className="stack">
      <section className="admin-stats" aria-label="Clientes">
        <Metric
          label="Clientes"
          value={data.organizations.total}
          detail={`${data.organizations.last7Days} nos últimos 7 dias`}
        />
      </section>
      <section className="admin-block">
        <div className="admin-head">
          <h2>Cobrança</h2>
          <p className="muted">Estado do plano de cada cliente. O valor pago não entra neste painel.</p>
        </div>
        {data.billing.length === 0 ? <p className="muted">Nenhum cliente tem cobrança ainda.</p> : null}
        <div className="admin-stats">
          {data.billing.map((row) => (
            <Metric key={row.status} label={billingLabel(row.status)} value={row.count} />
          ))}
          <Metric label="Sem cobrança" value={data.organizations.withoutBilling} />
        </div>
      </section>
    </div>
  );
}
