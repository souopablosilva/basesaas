import { resolveAppGate } from "@saas/api";
import { PendingInvites } from "../pending-invites";
import { headers } from "next/headers";
import Link from "next/link";

export default async function AppHomePage() {
  const gate = await resolveAppGate(await headers());
  const name = gate.kind === "unauthenticated" ? "" : gate.session.user.name;

  return (
    <main className="stack">
      <h1>Olá{name ? `, ${name}` : ""}</h1>
      <p>Kernel no ar. O domínio de exemplo é Notas, isolado por organização.</p>
      <PendingInvites />
      <p>
        <Link className="button" href="/app/notes">
          Abrir notas
        </Link>
      </p>
    </main>
  );
}
