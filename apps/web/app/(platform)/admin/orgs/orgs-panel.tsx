"use client";

import { trpc } from "@/lib/trpc";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { billingLabel, planLabel } from "../labels";

export function OrgsPanel() {
  const router = useRouter();
  const list = trpc.platform.orgs.useQuery();
  const start = trpc.platform.startSupport.useMutation();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function accompany(organizationId: string) {
    setError(null);
    try {
      await start.mutateAsync({ organizationId, reason });
      router.push("/app/notes");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível iniciar o acompanhamento.");
    }
  }

  if (list.isLoading) return <p className="muted">Carregando…</p>;
  if (list.error) return <p className="error">{list.error.message}</p>;

  return (
    <div className="stack">
      <div className="admin-card">
        <label>
          Motivo (mín. 6)
          <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={6} required />
        </label>
        <p className="muted">O motivo fica registrado na sessão de acompanhamento.</p>
      </div>
      {error ? <p className="error">{error}</p> : null}
      {list.data && list.data.length > 0 ? (
        <div className="admin-list">
          {list.data.map((org) => (
            <article className="admin-row" key={org.id}>
              <div>
                <strong>{org.name}</strong>
                <p className="muted">
                  {org.slug}
                  {org.billingStatus ? ` · ${planLabel(org.planKey)} · ${billingLabel(org.billingStatus)}` : " · sem cobrança"}
                </p>
              </div>
              <div className="admin-row-actions">
                <Link className="button ghost" href={`/admin/orgs/${org.id}`}>
                  Ver
                </Link>
                <button
                  type="button"
                  className="ghost"
                  disabled={reason.trim().length < 6 || start.isPending}
                  onClick={() => void accompany(org.id)}
                >
                  Acompanhar
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
      {list.data?.length === 0 ? <p className="admin-empty">Nenhum cliente ainda.</p> : null}
    </div>
  );
}
