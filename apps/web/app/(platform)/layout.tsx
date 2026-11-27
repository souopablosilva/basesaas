import { resolvePlatformGate } from "@saas/api";
import { auth } from "@saas/auth";
import { env } from "@saas/env";
import { PalettePicker } from "../(app)/palette-picker";
import { ThemeToggle } from "../(app)/theme-toggle";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminNav } from "./admin-nav";
import "./admin.css";

function initial(name: string) {
  const char = Array.from(name.trim())[0];
  return char ? char.toUpperCase() : "A";
}

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const gate = await resolvePlatformGate(await headers());
  if (gate.kind === "unauthenticated") {
    redirect("/sign-in?callbackUrl=/admin");
  }
  if (gate.kind === "forbidden") {
    return (
      <main className="admin-gate">
        <h1>Acesso restrito</h1>
        <p className="muted">Esta área é só para administradores da plataforma.</p>
        <p>
          <Link className="button" href="/app">
            Voltar ao app
          </Link>
        </p>
      </main>
    );
  }

  const name = gate.session.user.name || "Admin";

  async function signOut() {
    "use server";
    await auth.api.signOut({ headers: await headers() });
    redirect("/sign-in");
  }

  return (
    <div className="admin">
      <aside className="admin-side">
        <Link href="/admin" className="admin-brand">
          <span className="admin-mark" aria-hidden="true">
            {initial(env.APP_NAME)}
          </span>
          <span>{env.APP_NAME}</span>
        </Link>
        <AdminNav />
        <div className="admin-side-foot">
          <div className="admin-user">
            <span className="admin-mark" aria-hidden="true">
              {initial(name)}
            </span>
            <span>
              <strong>{name}</strong>
              <span className="muted">Administrador</span>
            </span>
          </div>
          <div className="admin-controls">
            <PalettePicker />
            <ThemeToggle />
          </div>
          <form action={signOut}>
            <button type="submit">Sair</button>
          </form>
        </div>
      </aside>
      <div className="admin-main">{children}</div>
    </div>
  );
}
