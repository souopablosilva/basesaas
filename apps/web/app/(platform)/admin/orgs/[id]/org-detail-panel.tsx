"use client";

import { trpc } from "@/lib/trpc";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { billingLabel, formatWhen, planLabel } from "../../labels";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function logoSrc(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

function billingTone(status: string | null | undefined) {
  if (status === "past_due" || status === "unpaid" || status === "suspended") return "warn";
  return "";
}

function initial(name: string) {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : "C";
}

function Crumb({ current }: { current?: string }) {
  return (
    <nav className="admin-crumb" aria-label="Trilha">
      <Link href="/admin/orgs">Clientes</Link>
      {current ? (
        <>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{current}</span>
        </>
      ) : null}
    </nav>
  );
}

export function OrgDetailPanel({ id }: { id: string }) {
  const router = useRouter();
  const org = trpc.platform.org.useQuery({ id }, { enabled: UUID.test(id) });
  const start = trpc.platform.startSupport.useMutation();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function accompany() {
    setError(null);
    try {
      await start.mutateAsync({ organizationId: id, reason });
      router.push("/app/notes");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível iniciar o acompanhamento.");
    }
  }

  if (!UUID.test(id)) {
    return (
      <div className="stack">
        <Crumb />
        <p className="error">Cliente não encontrado.</p>
      </div>
    );
  }
  if (org.isLoading) return <p className="muted">Carregando…</p>;
  if (org.error) {
    return (
      <div className="stack">
        <Crumb />
        <p className="error">{org.error.message}</p>
      </div>
    );
  }
  const data = org.data;
  if (!data) return null;
  const logo = logoSrc(data.logo);
  const tone = billingTone(data.billingStatus);

  return (
    <div className="stack">
      <Crumb current={data.name} />
      <header className="admin-identity">
        <div className="admin-avatar" aria-hidden="true">
          {logo ? <img src={logo} alt="" /> : initial(data.name)}
        </div>
        <div>
          <h1>{data.name}</h1>
          <p className="muted">{data.slug}</p>
        </div>
        <span className={tone ? `admin-badge ${tone}` : "admin-badge"}>{billingLabel(data.billingStatus)}</span>
      </header>
      <section className="admin-facts" aria-label="Resumo">
        <article className="admin-fact">
          <p className="muted">Plano</p>
          <strong>{planLabel(data.planKey)}</strong>
        </article>
        <article className="admin-fact">
          <p className="muted">Cobrança</p>
          <strong>{billingLabel(data.billingStatus)}</strong>
        </article>
        <article className="admin-fact">
          <p className="muted">Criado em</p>
          <strong>{formatWhen(data.createdAt)}</strong>
        </article>
      </section>
      <div className="admin-split">
        <section className="admin-card">
          <h2>Cadastro</h2>
          <dl className="admin-props">
            <div>
              <dt>Slug</dt>
              <dd>{data.slug}</dd>
            </div>
            <div>
              <dt>Nome legal</dt>
              <dd>{data.legalName?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Fuso</dt>
              <dd>{data.timezone ?? "—"}</dd>
            </div>
            <div>
              <dt>Teste até</dt>
              <dd>{formatWhen(data.trialEndsAt)}</dd>
            </div>
            <div>
              <dt>Período até</dt>
              <dd>{formatWhen(data.currentPeriodEndsAt)}</dd>
            </div>
          </dl>
        </section>
        <aside className="admin-card admin-aside" aria-label="Acompanhamento">
          <h2>Acompanhamento</h2>
          <p className="muted">Somente leitura por 30 minutos. O motivo fica registrado.</p>
          <label htmlFor="support-reason">
            Motivo
            <input
              id="support-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              minLength={6}
              required
            />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button type="button" disabled={reason.trim().length < 6 || start.isPending} onClick={() => void accompany()}>
            Acompanhar
          </button>
        </aside>
      </div>
    </div>
  );
}
