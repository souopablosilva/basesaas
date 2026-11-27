import { env } from "@saas/env";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kernel para o próximo SaaS",
  description:
    "Login, organizações, e-mail e cobrança prontos. Clone o repositório, troque a marca e escreva só o domínio.",
};

const features = [
  {
    title: "Ninguém entra na conta de outro",
    body: "E-mail e senha, código, link e Google quando o env tem as chaves. A permissão é checada no servidor.",
  },
  {
    title: "Cada cliente no seu canto",
    body: "Organização, convite e papéis. A nota de um workspace não aparece no outro.",
  },
  {
    title: "E-mails que saem",
    body: "Boas-vindas, código, senha, convite e recibo. Resend ou SMTP. Sem provedor, o link fica no log.",
  },
  {
    title: "Páginas de venda",
    body: "Home, planos, privacidade e termos. Troque os textos e publique.",
  },
  {
    title: "Você vê o que quebra",
    body: "Sentry e PostHog entram quando o env tem a chave. Sem chave, nada é enviado.",
  },
  {
    title: "O agente sabe onde mexer",
    body: "Skills e AGENTS.md dizem como criar domínio, migrar o banco, revisar segurança e publicar.",
  },
];

const questions = [
  {
    q: "Preciso saber programar?",
    a: "Precisa conversar com o agente e usar o terminal. O kernel já traz login, organização e e-mail. O agente escreve o domínio em cima de Notas.",
  },
  {
    q: "Cada SaaS é uma cópia?",
    a: "Sim. Clone este repositório, troque APP_ID, a marca e os planos. Não há pacote compartilhado nem update automático.",
  },
  {
    q: "Onde ficam as chaves?",
    a: "Só no env do deploy. O painel /admin liga o que já está configurado. Nada de chave no banco nem em variável NEXT_PUBLIC.",
  },
  {
    q: "O que são as notas?",
    a: "O sample de domínio. Tabela com organizationId, procedure no escopo da sessão e tela. Copie o padrão e apague quando o produto real existir.",
  },
  {
    q: "Consigo colocar no ar com domínio?",
    a: "Sim. O guia em docs/deploy-railway.md cobre Postgres, APP_URL em https e o domínio próprio. O health check é GET /api/health.",
  },
  {
    q: "O que ainda não é deste passo?",
    a: "Pagamentos continuam como estão: Stripe no código, sem mudança agora. AbacatePay segue no catálogo, sem transporte.",
  },
];

export default function HomePage() {
  return (
    <main className="wide stack">
      <section className="hero stack">
        <p className="muted">SaaS Brasil-first</p>
        <h1>Seu agente escreve o produto. {env.APP_NAME} já resolve a base.</h1>
        <p>
          Login, organizações, isolamento e e-mail testados. Você troca a marca e começa pelo domínio, sem
          refazer a fundação.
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
      <section className="plans" aria-label="O que já vem pronto">
        {features.map((feature) => (
          <article className="plan" key={feature.title}>
            <h2>{feature.title}</h2>
            <p className="muted">{feature.body}</p>
          </article>
        ))}
      </section>
      <section className="stack" id="faq">
        <h2>Perguntas</h2>
        {questions.map((item) => (
          <details className="plan" key={item.q}>
            <summary>{item.q}</summary>
            <p className="muted">{item.a}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
