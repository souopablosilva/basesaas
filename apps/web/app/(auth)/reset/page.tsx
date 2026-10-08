"use client";

import { authClient } from "@saas/auth/client";
import Link from "next/link";
import { useState } from "react";

export default function ResetRequestPage() {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const { error: resetError } = await authClient.requestPasswordReset({
      email: String(formData.get("email") ?? ""),
      redirectTo: "/reset-password",
    });
    setPending(false);
    if (resetError) {
      setError(resetError.message ?? "Não foi possível enviar o e-mail.");
      return;
    }
    setDone(true);
  }

  return (
    <main className="stack">
      <h1>Redefinir senha</h1>
      {done ? (
        <p>Se o e-mail existir, enviamos um link. Em dev, veja o log do servidor.</p>
      ) : (
        <form className="stack" action={onSubmit}>
          <label>
            E-mail
            <input name="email" type="email" required autoComplete="email" />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button type="submit" disabled={pending}>
            {pending ? "Enviando…" : "Enviar link"}
          </button>
        </form>
      )}
      <p>
        <Link href="/sign-in">Voltar</Link>
      </p>
    </main>
  );
}
