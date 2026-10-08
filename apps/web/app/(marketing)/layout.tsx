import { ThemeToggle } from "../(app)/theme-toggle";
import { env } from "@saas/env";
import Link from "next/link";
import type { ReactNode } from "react";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <nav className="shell">
        <div className="nav-links">
          <Link className="brand" href="/">
            {env.APP_NAME}
          </Link>
          <Link href="/pricing">Planos</Link>
        </div>
        <div className="nav-actions">
          <ThemeToggle />
          <Link href="/sign-in">Entrar</Link>
          <Link className="button" href="/sign-up">
            Começar
          </Link>
        </div>
      </nav>
      {children}
      <footer className="marketing-footer">
        <Link href="/privacy">Privacidade</Link>
        <Link href="/terms">Termos</Link>
      </footer>
    </>
  );
}
