"use client";

import { authClient } from "@saas/auth/client";
import { safePath } from "@/lib/safe-path";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

export function SignInForm({ googleEnabled }: { googleEnabled: boolean }) {
  return (
    <Suspense>
      <SignInFields googleEnabled={googleEnabled} />
    </Suspense>
  );
}

function passwordSignInMessage(error: { message?: string; code?: string }) {
  if (error.message?.includes("bloqueada") || error.code === "BANNED_USER") {
    return "Esta conta está bloqueada.";
  }
  if (
    error.code === "INVALID_EMAIL_OR_PASSWORD" ||
    error.message === "Invalid email or password" ||
    !error.message
  ) {
    return "E-mail ou senha incorretos.";
  }
  return error.message;
}

function leavesForTwoFactor(data: unknown) {
  return (
    typeof data === "object" &&
    data !== null &&
    "twoFactorRedirect" in data &&
    Boolean((data as { twoFactorRedirect?: boolean }).twoFactorRedirect)
  );
}

function SignInFields({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safePath(searchParams.get("callbackUrl"));
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onPassword(formData: FormData) {
    setPending(true);
    setError(null);
    const { data, error: signInError } = await authClient.signIn.email({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      callbackURL: callbackUrl,
    });
    setPending(false);
    if (signInError) {
      setError(passwordSignInMessage(signInError));
      return;
    }
    if (leavesForTwoFactor(data)) return;
    router.push(callbackUrl);
    router.refresh();
  }

  async function sendCode() {
    setPending(true);
    setError(null);
    setNotice(null);
    const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    setPending(false);
    if (otpError) {
      setError(otpError.message ?? "Não foi possível enviar o código.");
      return;
    }
    setCodeSent(true);
    setNotice("Se o e-mail existir, o código foi enviado. Ele expira em 5 minutos.");
  }

  async function confirmCode() {
    setPending(true);
    setError(null);
    const { data, error: otpError } = await authClient.signIn.emailOtp({ email, otp: code });
    setPending(false);
    if (otpError) {
      setError(otpError.message ?? "Código inválido.");
      return;
    }
    if (leavesForTwoFactor(data)) return;
    router.push(callbackUrl);
    router.refresh();
  }

  async function sendLink() {
    setPending(true);
    setError(null);
    setNotice(null);
    const { error: linkError } = await authClient.signIn.magicLink({
      email,
      callbackURL: callbackUrl,
    });
    setPending(false);
    if (linkError) {
      setError(linkError.message ?? "Não foi possível enviar o link.");
      return;
    }
    setNotice("Se o e-mail existir, o link de acesso foi enviado.");
  }

  async function google() {
    setError(null);
    await authClient.signIn.social({ provider: "google", callbackURL: callbackUrl });
  }

  async function passkeySignIn() {
    setPending(true);
    setError(null);
    setNotice(null);
    const { data, error: passkeyError } = await authClient.signIn.passkey();
    setPending(false);
    if (passkeyError) {
      setError(passkeyError.message ?? "Não foi possível entrar com passkey.");
      return;
    }
    if (leavesForTwoFactor(data)) return;
    router.push(callbackUrl);
    router.refresh();
  }

  const signUpHref = `/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  return (
    <main>
      <h1>Entrar</h1>
      <p className="auth-lead">
        Não tem conta? <Link href={signUpHref}>Criar conta</Link>
      </p>
      {googleEnabled ? (
        <button type="button" className="ghost" onClick={() => void google()}>
          Continuar com Google
        </button>
      ) : null}
      {googleEnabled ? <p className="auth-or">ou</p> : null}
      <form className="stack" action={onPassword}>
        <label>
          E-mail
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Senha
          <input name="password" type="password" required minLength={10} autoComplete="current-password" />
        </label>
        <button type="submit" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      <p className="auth-or">ou</p>
      <div className="auth-alt">
        <button type="button" className="ghost" disabled={pending} onClick={() => void passkeySignIn()}>
          Entrar com passkey
        </button>
        <button type="button" className="ghost" disabled={pending || !email} onClick={() => void sendCode()}>
          Receber código
        </button>
        <button type="button" className="ghost" disabled={pending || !email} onClick={() => void sendLink()}>
          Receber link
        </button>
      </div>
      {notice ? <p className="muted">{notice}</p> : null}
      {codeSent ? (
        <label>
          Código
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
      ) : null}
      {codeSent ? (
        <button type="button" disabled={pending || code.length < 6} onClick={() => void confirmCode()}>
          Confirmar código
        </button>
      ) : null}
      <p className="auth-fine">
        <Link href="/reset">Esqueci a senha</Link>
      </p>
      <p className="auth-fine">
        Ao entrar, você concorda com os <Link href="/terms">termos</Link> e a <Link href="/privacy">privacidade</Link>.
      </p>
    </main>
  );
}
