import { resolvePlatformGate } from "@saas/api";
import { auth } from "@saas/auth";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const gate = await resolvePlatformGate(await headers());
  if (gate.kind === "unauthenticated") {
    redirect("/sign-in?callbackUrl=/platform");
  }
  if (gate.kind === "forbidden") {
    return (
      <main>
        <h1>Acesso restrito</h1>
        <p>Esta área é só para administradores da plataforma.</p>
        <p>
          <Link href="/app">Voltar ao app</Link>
        </p>
      </main>
    );
  }

  async function signOut() {
    "use server";
    await auth.api.signOut({ headers: await headers() });
    redirect("/sign-in");
  }

  return (
    <>
      <nav className="shell">
        <div className="nav-links">
          <Link href="/platform">Integrações</Link>
          <Link href="/platform/orgs">Organizações</Link>
          <Link href="/app">App</Link>
        </div>
        <div className="nav-actions">
          <form action={signOut}>
            <button type="submit">Sair</button>
          </form>
        </div>
      </nav>
      {children}
    </>
  );
}
