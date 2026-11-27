"use client";

import { authClient } from "@saas/auth/client";
import { trpc } from "@/lib/trpc";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TwoFactorPanel } from "./two-factor-panel";
import { PasskeyPanel } from "./passkey-panel";

export default function ProfileSettingsPage() {
  const router = useRouter();
  const remove = trpc.privacy.deleteAccount.useMutation();
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!window.confirm("Isso anonimiza sua conta. Organizações das quais você é owner precisam ser transferidas antes.")) {
      return;
    }
    setError(null);
    try {
      await remove.mutateAsync();
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível excluir.");
    }
  }

  return (
    <main className="stack">
      <h1>Conta</h1>
      <TwoFactorPanel />
      <PasskeyPanel />
      <p className="muted">Exclusão anonimiza e-mail e nome (LGPD). Não apaga o workspace de outros membros.</p>
      {error ? <p className="error">{error}</p> : null}
      <button type="button" className="danger" onClick={() => void onDelete()} disabled={remove.isPending}>
        Excluir minha conta
      </button>
    </main>
  );
}
