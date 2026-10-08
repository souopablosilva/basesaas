"use client";

import { trpc } from "@/lib/trpc";
import { useRouter } from "next/navigation";
import { useState } from "react";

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

  if (list.isLoading) return <p>Carregando…</p>;
  if (list.error) return <p className="error">{list.error.message}</p>;

  return (
    <div className="stack">
      <label>
        Motivo (mín. 6)
        <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={6} required />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {list.data?.map((org) => (
        <article className="note row" key={org.id}>
          <div>
            <strong>{org.name}</strong>
            <p className="muted">{org.slug}</p>
          </div>
          <button type="button" className="ghost" disabled={reason.trim().length < 6 || start.isPending} onClick={() => void accompany(org.id)}>
            Acompanhar
          </button>
        </article>
      ))}
    </div>
  );
}
