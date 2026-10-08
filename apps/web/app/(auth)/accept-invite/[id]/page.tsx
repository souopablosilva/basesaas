import { auth } from "@saas/auth";
import { headers } from "next/headers";
import Link from "next/link";
import { AcceptInviteActions } from "./accept-invite-actions";

export default async function AcceptInvitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  const callback = `/accept-invite/${id}`;

  if (!session) {
    return (
      <main className="stack">
        <h1>Convite para uma organização</h1>
        <p>Entre ou crie conta com o e-mail que recebeu o convite.</p>
        <p>
          <Link className="button" href={`/sign-in?callbackUrl=${encodeURIComponent(callback)}`}>
            Entrar
          </Link>
        </p>
        <p>
          <Link href={`/sign-up?callbackUrl=${encodeURIComponent(callback)}`}>Criar conta</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="stack">
      <h1>Convite</h1>
      <AcceptInviteActions invitationId={id} email={session.user.email} />
    </main>
  );
}
