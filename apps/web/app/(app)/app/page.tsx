import { resolveAppGate } from "@saas/api";
import { PendingInvites } from "../pending-invites";
import { headers } from "next/headers";

export default async function AppHomePage() {
  const gate = await resolveAppGate(await headers());
  const name = gate.kind === "unauthenticated" ? "" : gate.session.user.name;

  return (
    <main className="stack">
      <h1>Olá{name ? `, ${name}` : ""}</h1>
      <p>Kernel no ar. O domínio do produto entra aqui, isolado por organização.</p>
      <PendingInvites />
    </main>
  );
}
