"use client";

import { authClient } from "@saas/auth/client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    const password = String(formData.get("password") ?? "");
    setPending(true);
    setError(null);
    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    setPending(false);
    if (resetError) {
      setError(resetError.message ?? "Link inválido ou expirado.");
      return;
    }
    router.push("/sign-in");
  }

  if (!token) {
    return (
      <main className="stack">
        <h1>Redefinir senha</h1>
        <p className="error">Falta o token. Peça um novo link.</p>
        <p>
          <Link href="/reset">Pedir link</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="stack">
      <h1>Nova senha</h1>
      <form className="stack" action={onSubmit}>
        <label>
          Senha (mín. 10)
          <input name="password" type="password" required minLength={10} autoComplete="new-password" />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? "Salvando…" : "Salvar senha"}
        </button>
      </form>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
