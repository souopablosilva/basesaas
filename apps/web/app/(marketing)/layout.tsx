import { PalettePicker } from "../(app)/palette-picker";
import { ThemeToggle } from "../(app)/theme-toggle";
import { getPlatformSettings } from "@saas/db";
import { env } from "@saas/env";
import Link from "next/link";
import type { ReactNode } from "react";
import { REPO_URL } from "@/lib/links";

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const settings = await getPlatformSettings();
  return (
    <>
      <nav className="shell">
        <div className="nav-links">
          <Link className="brand" href="/">
            {env.APP_NAME}
          </Link>
          <Link href="/pricing">Planos</Link>
          <Link href="/#faq">Perguntas</Link>
        </div>
        <div className="nav-actions">
          <PalettePicker />
          <ThemeToggle />
          <Link href="/sign-in">Entrar</Link>
          <Link className="button" href="/sign-up">
            Começar
          </Link>
        </div>
      </nav>
      {children}
      <footer className="marketing-footer">
        <Link href="/#faq">Perguntas</Link>
        <Link href="/privacy">Privacidade</Link>
        <Link href="/terms">Termos</Link>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>
        {env.COFFEE_URL ? (
          <a href={env.COFFEE_URL} target="_blank" rel="noreferrer">
            Pague um café
          </a>
        ) : null}
        {settings.supportEmail ? <a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a> : null}
      </footer>
    </>
  );
}
