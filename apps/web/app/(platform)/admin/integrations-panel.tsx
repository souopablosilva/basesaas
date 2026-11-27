"use client";

import { trpc } from "@/lib/trpc";
import { useState } from "react";

export function IntegrationsPanel() {
  const utils = trpc.useUtils();
  const list = trpc.platform.integrations.list.useQuery();
  const setEnabled = trpc.platform.integrations.set.useMutation({
    onSuccess: async () => {
      await utils.platform.integrations.list.invalidate();
    },
  });
  const [error, setError] = useState<string | null>(null);

  if (list.isLoading) return <p className="muted">Carregando catálogo…</p>;
  if (list.error) return <p className="error">{list.error.message}</p>;

  return (
    <div className="stack">
      {list.data?.capabilities.map((capability) => (
        <section key={capability.id} className="admin-capability">
          <div>
            <h3>{capability.label}</h3>
            <p className="muted">{capability.description}</p>
            <p className="muted">
              {capability.selection === "multiple" ? "Ligados" : "Ativo"}:{" "}
              <strong>{capability.activeProviderIds.join(", ") || "nenhum"}</strong> ({capability.activeSourceLabel})
            </p>
            {capability.warning ? <p className="error">{capability.warning}</p> : null}
          </div>
          {capability.providers.map((provider) => (
            <label className="provider" key={provider.id}>
              <input
                type={capability.selection === "single" ? "radio" : "checkbox"}
                name={capability.id}
                value={provider.id}
                disabled={!provider.selectable || setEnabled.isPending}
                checked={provider.enabled}
                onChange={async (event) => {
                  setError(null);
                  try {
                    await setEnabled.mutateAsync({
                      capability: capability.id,
                      providerId: provider.id,
                      enabled: capability.selection === "single" ? true : event.target.checked,
                    });
                  } catch (caught) {
                    setError(caught instanceof Error ? caught.message : "Não foi possível salvar.");
                  }
                }}
              />
              <strong>{provider.label}</strong>
              <span className="muted hint">
                {provider.implemented
                  ? provider.configured
                    ? `Configurado no env (${provider.envHint})`
                    : `Sem credenciais no env (${provider.envHint})`
                  : `No catálogo, transporte ainda não implementado (${provider.envHint})`}
              </span>
            </label>
          ))}
        </section>
      ))}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
