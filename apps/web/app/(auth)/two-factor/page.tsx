"use client";

import { authClient } from "@saas/auth/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const value = String(formData.get("code") ?? "");
    const result = backup
      ? await authClient.twoFactor.verifyBackupCode({ code: value })
      : await authClient.twoFactor.verifyTotp({ code: value });
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Código inválido.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  return (
    <main>
      <h1>Verificação em duas etapas</h1>
      <p className="muted">
        {backup ? "Use um dos códigos de recuperação que você guardou." : "Digite o código do aplicativo autenticador."}
      </p>
      <form className="stack" action={onSubmit}>
        <label>
          Código
          <input
            name="code"
            inputMode={backup ? "text" : "numeric"}
            autoComplete="one-time-code"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={pending || code.length < 6}>
          {pending ? "Verificando…" : "Continuar"}
        </button>
      </form>
      <button type="button" className="ghost" onClick={() => setBackup((value) => !value)}>
        {backup ? "Usar o aplicativo autenticador" : "Usar código de recuperação"}
      </button>
    </main>
  );
}
