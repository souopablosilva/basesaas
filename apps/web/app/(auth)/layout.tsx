import { env } from "@saas/env";
import Link from "next/link";
import type { ReactNode } from "react";
import "./auth.css";

function initial(name: string) {
  const char = Array.from(name.trim())[0];
  return char ? char.toUpperCase() : "A";
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <Link className="auth-home" href="/">
        <span aria-hidden="true">‹</span> Início
      </Link>
      <div className="auth-frame">
        <div className="auth-mark" aria-hidden="true">
          {initial(env.APP_NAME)}
        </div>
        {children}
      </div>
    </div>
  );
}
