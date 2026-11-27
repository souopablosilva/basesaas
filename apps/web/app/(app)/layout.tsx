import { resolveAppGate } from "@saas/api";
import { auth } from "@saas/auth";
import { OrgSwitcher } from "./org-switcher";
import { PalettePicker } from "./palette-picker";
import { SupportBanner } from "./support-banner";
import { ThemeToggle } from "./theme-toggle";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

async function listOrganizations() {
  try {
    const listed = await auth.api.listOrganizations({ headers: await headers() });
    return (listed ?? []).map((org) => ({ id: org.id, name: org.name, slug: org.slug }));
  } catch {
    return [];
  }
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const gate = await resolveAppGate(await headers());
  if (gate.kind === "unauthenticated") redirect("/sign-in");
  if (gate.kind === "needs-onboarding") redirect("/app/onboarding");
  const support = gate.kind === "support";
  const isPlatformAdmin = gate.session.user.role === "super_admin";
  const organizations = support ? [] : await listOrganizations();
  const activeOrganizationId = gate.session.session.activeOrganizationId ?? "";

  async function signOut() {
    "use server";
    await auth.api.signOut({ headers: await headers() });
    redirect("/sign-in");
  }

  return (
    <div className="app-shell">
      {support ? <SupportBanner /> : null}
      <nav className="shell">
        <div className="nav-links">
          <Link href="/app">Início</Link>
          <Link href="/app/notes">Notas</Link>
          {support ? null : (
            <>
              <Link href="/app/settings/members">Equipe</Link>
              <Link href="/app/settings/organization">Organização</Link>
              <Link href="/app/settings/billing">Cobrança</Link>
              <Link href="/app/settings/profile">Conta</Link>
            </>
          )}
          {isPlatformAdmin ? <Link href="/admin">Admin</Link> : null}
        </div>
        <div className="nav-actions">
          {support ? null : (
            <OrgSwitcher initialOrgs={organizations} activeOrganizationId={activeOrganizationId} />
          )}
          <PalettePicker />
          <ThemeToggle />
          <form action={signOut}>
            <button type="submit">Sair</button>
          </form>
        </div>
      </nav>
      {children}
    </div>
  );
}
