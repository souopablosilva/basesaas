"use client";

import { authClient } from "@saas/auth/client";
import { useState } from "react";

function secretFromUri(uri: string) {
  try {
    return new URL(uri).searchParams.get("secret") ?? uri;
  } catch {
    return uri;
  }
}

export function TwoFactorPanel() {
  const session = authClient.useSession();
  const enabled = Boolean(session.data?.user.twoFactorEnabled);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function enable() {
    setPending(true);
    setError(null);
    setNotice(null);
    const { data, error: enableError } = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (enableError || !data || data.method !== "totp") {
      setError(enableError?.message ?? "Não foi possível ativar a verificação.");
      return;
    }
    setTotpUri(data.totpURI);
    setBackupCodes(data.backupCodes);
    setCode("");
    setNotice("Guarde os códigos de recuperação. Eles aparecem só desta vez. Digite o código do aplicativo para concluir.");
  }

  async function confirm() {
    setPending(true);
    setError(null);
    const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (verifyError) {
      setError(verifyError.message ?? "Código inválido.");
      return;
    }
    setTotpUri(null);
    setCode("");
    setNotice("Verificação ativa. O próximo login pede o código do aplicativo.");
    void session.refetch();
  }

  async function disable() {
    setPending(true);
    setError(null);
    const { error: disableError } = await authClient.twoFactor.disable({ password });
    setPending(false);
    if (disableError) {
      setError(disableError.message ?? "Não foi possível desativar.");
      return;
    }
    setTotpUri(null);
    setBackupCodes([]);
    setNotice("Verificação em duas etapas desativada.");
    void session.refetch();
  }

  return (
    <section className="stack panel">
      <h2>Verificação em duas etapas</h2>
      <p className="muted">
        {enabled
          ? "A conta pede um código do aplicativo autenticador além da senha."
          : "Opcional. Use um aplicativo autenticador. A senha da conta confirma a mudança."}
      </p>
      <label>
        Senha da conta
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="muted">{notice}</p> : null}
      {totpUri ? (
        <div className="stack">
          <p className="muted">Adicione esta chave no aplicativo autenticador.</p>
          <p>
            <code>{secretFromUri(totpUri)}</code>
          </p>
        </div>
      ) : null}
      {backupCodes.length > 0 ? (
        <ul>
          {backupCodes.map((item) => (
            <li key={item}>
              <code>{item}</code>
            </li>
          ))}
        </ul>
      ) : null}
      {enabled ? (
        <button type="button" className="danger" disabled={pending || password.length < 10} onClick={() => void disable()}>
          Desativar
        </button>
      ) : totpUri ? (
        <>
          <label>
            Código do aplicativo
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </label>
          <button type="button" disabled={pending || code.length < 6} onClick={() => void confirm()}>
            Confirmar código
          </button>
        </>
      ) : (
        <button type="button" disabled={pending || password.length < 10} onClick={() => void enable()}>
          Ativar
        </button>
      )}
    </section>
  );
}
