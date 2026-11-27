"use client";

import { authClient } from "@saas/auth/client";
import { safePath } from "@/lib/safe-path";
import { trpc } from "@/lib/trpc";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

export function SignUpForm({ googleEnabled }: { googleEnabled: boolean }) {
  return (
    <Suspense>
      <SignUpFields googleEnabled={googleEnabled} />
    </Suspense>
  );
}

function SignUpFields({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safePath(searchParams.get("callbackUrl"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const record = trpc.privacy.recordSignup.useMutation();

  async function onSubmit(formData: FormData) {
    if (!formData.get("terms")) {
      setError("Aceite os termos e a privacidade para criar a conta.");
      return;
    }
    setPending(true);
    setError(null);
    const { error: signUpError } = await authClient.signUp.email({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      callbackURL: callbackUrl,
    });
    if (signUpError) {
      setPending(false);
      setError(signUpError.message ?? "Não foi possível criar a conta.");
      return;
    }
    try {
      await record.mutateAsync({ marketing: Boolean(formData.get("marketing")) });
    } catch {
      /* conta criada; consentimento pode ser refeito depois */
    }
    setPending(false);
    router.push(callbackUrl);
    router.refresh();
  }

  async function google() {
    await authClient.signIn.social({ provider: "google", callbackURL: callbackUrl });
  }

  return (
    <main>
      <h1>Criar conta</h1>
      <p className="auth-lead">
        Já tem conta? <Link href={`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Entrar</Link>
      </p>
      {googleEnabled ? (
        <button type="button" className="ghost" onClick={() => void google()}>
          Continuar com Google
        </button>
      ) : null}
      {googleEnabled ? <p className="auth-or">ou</p> : null}
      <form className="stack" action={onSubmit}>
        <label>
          Nome
          <input name="name" required minLength={2} autoComplete="name" />
        </label>
        <label>
          E-mail
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Senha (mín. 10)
          <input name="password" type="password" required minLength={10} autoComplete="new-password" />
        </label>
        <label className="check">
          <input name="terms" type="checkbox" required />
          <span>
            Li e aceito os <Link href="/terms">termos</Link> e a <Link href="/privacy">privacidade</Link>.
          </span>
        </label>
        <label className="check">
          <input name="marketing" type="checkbox" />
          <span>Quero receber novidades (opcional).</span>
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? "Criando…" : "Criar conta"}
        </button>
      </form>
    </main>
  );
}
