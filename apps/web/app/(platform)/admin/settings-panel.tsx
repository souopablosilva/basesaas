"use client";

import { trpc } from "@/lib/trpc";
import { useEffect, useState, type FormEvent } from "react";

export function SettingsPanel() {
  const settings = trpc.platform.settings.useQuery();
  const update = trpc.platform.updateSettings.useMutation();
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [supportEmail, setSupportEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!settings.data) return;
    setSignupEnabled(settings.data.signupEnabled);
    setSupportEmail(settings.data.supportEmail);
  }, [settings.data]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const saved = await update.mutateAsync({ signupEnabled, supportEmail: supportEmail.trim() });
      setSignupEnabled(saved.signupEnabled);
      setSupportEmail(saved.supportEmail);
      setNotice("Configuração salva.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar.");
    }
  }

  if (settings.isLoading) return <p>Carregando…</p>;
  if (settings.error) return <p className="error">{settings.error.message}</p>;

  return (
    <form className="stack" onSubmit={(event) => void onSubmit(event)}>
      <label className="check">
        <input type="checkbox" checked={signupEnabled} onChange={(event) => setSignupEnabled(event.target.checked)} />
        <span>Cadastro aberto. Desmarcar impede conta nova. Quem já existe continua entrando.</span>
      </label>
      <label>
        E-mail de suporte
        <input
          type="email"
          value={supportEmail}
          placeholder="opcional, aparece no rodapé público"
          onChange={(event) => setSupportEmail(event.target.value)}
        />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="muted">{notice}</p> : null}
      <button type="submit" disabled={update.isPending}>
        {update.isPending ? "Salvando…" : "Salvar"}
      </button>
    </form>
  );
}
