"use client";

import { authClient } from "@saas/auth/client";
import Link from "next/link";
import { useEffect, useState } from "react";

type UserInvite = { id: string; organizationId: string; status: string };

export function PendingInvites() {
  const [invites, setInvites] = useState<UserInvite[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await authClient.organization.listUserInvitations();
      if (cancelled) return;
      const pending = (data ?? []).filter((invite) => invite.status === "pending");
      setInvites(pending as UserInvite[]);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (invites.length === 0) return null;

  return (
    <section className="stack">
      <h2>Convites para você</h2>
      {invites.map((invite) => (
        <p key={invite.id}>
          <Link href={`/accept-invite/${invite.id}`}>Abrir convite</Link>
        </p>
      ))}
    </section>
  );
}
