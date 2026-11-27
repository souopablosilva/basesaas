"use client";

import { authClient } from "@saas/auth/client";
import { useState } from "react";

function passkeyLabel(item: { name?: string | null; deviceType: string; backedUp: boolean }) {
  if (item.name) return item.name;
  return item.deviceType === "multiDevice" ? "Passkey sincronizada" : "Passkey deste dispositivo";
}

export function PasskeyPanel() {
  const passkeys = authClient.useListPasskeys();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function add() {
    setPending(true);
    setError(null);
    setNotice(null);
    const { error: addError } = await authClient.passkey.addPasskey({ name: name.trim() || undefined });
    setPending(false);
    if (addError) {
      setError(addError.message ?? "Não foi possível criar a passkey.");
      return;
    }
    setName("");
    setNotice("Passkey criada. No próximo login você pode entrar sem senha.");
  }

  async function remove(id: string) {
    if (!window.confirm("Remover esta passkey? O login com ela deixa de funcionar.")) return;
    setPending(true);
    setError(null);
    setNotice(null);
    const { error: deleteError } = await authClient.passkey.deletePasskey({ id });
    setPending(false);
    if (deleteError) {
      setError(deleteError.message ?? "Não foi possível remover a passkey.");
      return;
    }
    setNotice("Passkey removida.");
  }

  const items = passkeys.data ?? [];

  return (
    <section className="stack panel">
      <h2>Passkeys</h2>
      <p className="muted">
        Entre sem senha usando a biometria ou o PIN do dispositivo. A chave fica no dispositivo ou no seu
        gerenciador de senhas.
      </p>
      {items.length > 0 ? (
        <ul className="stack">
          {items.map((item) => (
            <li key={item.id}>
              <strong>{passkeyLabel(item)}</strong>{" "}
              <span className="muted">
                {item.createdAt
                  ? `criada em ${new Date(item.createdAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}`
                  : ""}
                {item.backedUp ? " · sincronizada" : ""}
              </span>{" "}
              <button type="button" className="danger" disabled={pending} onClick={() => void remove(item.id)}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Nenhuma passkey cadastrada.</p>
      )}
      <label>
        Nome da passkey (opcional)
        <input
          value={name}
          maxLength={60}
          placeholder="Ex.: MacBook do trabalho"
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="muted">{notice}</p> : null}
      <button type="button" disabled={pending} onClick={() => void add()}>
        Criar passkey
      </button>
    </section>
  );
}
