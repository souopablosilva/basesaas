"use client";

import { authClient } from "@saas/auth/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Invitation = {
  email: string;
  organizationName: string;
  inviterEmail: string;
};

export function AcceptInviteActions(props: { invitationId: string; email: string }) {
  const router = useRouter();
  const [invite, setInvite] = useState<Invitation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data, error: loadError } = await authClient.organization.getInvitation({
        query: { id: props.invitationId },
      });
      if (cancelled) return;
      if (loadError || !data) {
        setError(loadError?.message ?? "Convite inválido, expirado ou de outro e-mail.");
        return;
      }
      setInvite(data as Invitation);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [props.invitationId]);

  async function onAccept() {
    setPending(true);
    setError(null);
    const { data, error: acceptError } = await authClient.organization.acceptInvitation({
      invitationId: props.invitationId,
    });
    if (acceptError) {
      setPending(false);
      setError(acceptError.message ?? "Não foi possível aceitar o convite.");
      return;
    }
    const organizationId = data?.invitation?.organizationId;
    if (organizationId) {
      await authClient.organization.setActive({ organizationId });
    }
    setPending(false);
    router.push("/app");
    router.refresh();
  }

  return (
    <div className="stack">
      {invite ? (
        <>
          <p>
            {invite.inviterEmail} convidou <strong>{invite.email}</strong> para {invite.organizationName}.
          </p>
          <p className="muted">Sessão atual: {props.email}</p>
          <button type="button" onClick={() => void onAccept()} disabled={pending}>
            {pending ? "Entrando…" : "Aceitar e entrar"}
          </button>
        </>
      ) : !error ? (
        <p className="muted">Carregando convite…</p>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
