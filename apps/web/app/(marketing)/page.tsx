import { env } from "@saas/env";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="wide stack">
      <section className="hero stack">
        <p className="muted">SaaS Brasil-first</p>
        <h1>{env.APP_NAME}</h1>
        <p>
          Auth, organizações, isolamento, e-mail e cobrança (cartão e PIX) já no kernel. Você escreve o
          domínio — o sample é Notas.
        </p>
        <p className="row">
          <Link className="button" href="/sign-up">
            Criar conta
          </Link>
          <Link className="button ghost" href="/pricing">
            Ver planos
          </Link>
        </p>
      </section>
      <section className="plans">
        <article className="plan">
          <h2>Multi-tenant</h2>
          <p className="muted">Workspace, convites, papéis e dados isolados na sessão — nunca no body.</p>
        </article>
        <article className="plan">
          <h2>Cobrança</h2>
          <p className="muted">Trial starter, Stripe cartão e PIX anual. O webhook assinado é quem libera o plano.</p>
        </article>
        <article className="plan">
          <h2>Integrações</h2>
          <p className="muted">Painel escolhe Resend, SMTP, Stripe, PIX. Chaves só no env do deploy.</p>
        </article>
      </section>
    </main>
  );
}
