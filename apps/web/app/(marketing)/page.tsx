import { env } from "@saas/env";
import type { Metadata } from "next";
import Link from "next/link";
import { REPO_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "Kernel aberto para o seu próximo SaaS",
  description:
    "Login, organizações, cobrança e LGPD prontos e testados. Clone o repositório, troque a marca e escreva só o domínio. Gratuito — se ajudar, pague um café.",
};

const metrics = ["TypeScript strict", "75 testes unitários", "12 specs E2E", "Migrações Drizzle", "LGPD pronta"];

const features = [
  {
    title: "Ninguém entra na conta de outro",
    body: "E-mail e senha, código, link mágico, Google e passkey. A permissão é checada no servidor, nunca no proxy.",
  },
  {
    title: "Cada cliente no seu canto",
    body: "Organização, convite e papéis. A nota de um workspace não aparece no outro — e o teste E2E prova isso.",
  },
  {
    title: "Cobrança sem susto",
    body: "Stripe com cartão e PIX, webhook com assinatura, ledger em duas fases. Sucesso de Checkout não libera plano.",
  },
  {
    title: "E-mails que saem",
    body: "Boas-vindas, código, senha, convite e recibo. Resend ou SMTP. Sem provedor, o link fica no log.",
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

const steps = [
  {
    title: "Clone",
    body: "Um repositório por SaaS. Sem pacote compartilhado, sem update automático, sem lock-in.",
  },
  {
    title: "Troque a marca",
    body: "APP_ID, APP_NAME, planos e textos. As chaves ficam só no env do deploy.",
  },
  {
    title: "Copie as notas",
    body: "O domínio de exemplo ensina o padrão: tabela com organizationId, procedure no escopo da sessão e tela.",
  },
];

const stack = [
  { name: "Next.js 16", detail: "App Router" },
  { name: "tRPC 11", detail: "API tipada" },
  { name: "Better Auth", detail: "orgs, 2FA, passkey" },
  { name: "Drizzle + Postgres", detail: "migrações versionadas" },
  { name: "Stripe", detail: "cartão e PIX" },
  { name: "Playwright + Vitest", detail: "E2E e unitários" },
];

const questions = [
  {
    q: "Quanto custa?",
    a: "Nada. O kernel é aberto e gratuito. Se ele te economizou um fim de semana, pague um café — o link está no rodapé.",
  },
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
];

export default function HomePage() {
  return (
    <main className="wide stack">
      <section className="hero">
        <div className="stack">
          <p className="muted">Kernel aberto · Brasil-first</p>
          <h1>Seu agente escreve o produto. {env.APP_NAME} já resolve a base.</h1>
          <p>
            Login, organizações, isolamento, cobrança e e-mail testados. Você troca a marca e começa pelo
            domínio, sem refazer a fundação.
          </p>
          <p className="row">
            <Link className="button" href="/sign-up">
              Criar conta
            </Link>
            <a className="button ghost" href={REPO_URL} target="_blank" rel="noreferrer">
              Ver no GitHub
            </a>
          </p>
          <ul className="badges" aria-label="Números do projeto">
            {metrics.map((metric) => (
              <li className="usage" key={metric}>
                {metric}
              </li>
            ))}
          </ul>
        </div>
        <div className="terminal" aria-label="Como começar no terminal">
          <p>
            <span>$</span> git clone {REPO_URL.replace("https://", "")}
          </p>
          <p>
            <span>$</span> pnpm install
          </p>
          <p>
            <span>$</span> docker compose up --build -d
          </p>
          <p className="muted"># Postgres, migração, seed e Next em 127.0.0.1</p>
        </div>
      </section>
      <section className="plans" aria-label="O que já vem pronto">
        {features.map((feature) => (
          <article className="plan" key={feature.title}>
            <h2>{feature.title}</h2>
            <p className="muted">{feature.body}</p>
          </article>
        ))}
      </section>
      <section className="stack">
        <h2>Do clone ao domínio</h2>
        <ol className="steps">
          {steps.map((step, index) => (
            <li className="plan" key={step.title}>
              <p className="step-number" aria-hidden="true">
                {index + 1}
              </p>
              <h3>{step.title}</h3>
              <p className="muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="stack">
        <h2>Stack</h2>
        <ul className="stack-list">
          {stack.map((item) => (
            <li key={item.name}>
              <strong>{item.name}</strong> <span className="muted">{item.detail}</span>
            </li>
          ))}
        </ul>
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
      {env.COFFEE_URL ? (
        <section className="coffee stack">
          <h2>Gostou? Pague um café</h2>
          <p className="muted">
            Este kernel é aberto e não cobra nada. Se ele te poupou trabalho, um café mantém o projeto andando.
          </p>
          <p className="row">
            <a className="button" href={env.COFFEE_URL} target="_blank" rel="noreferrer">
              Pagar um café
            </a>
          </p>
        </section>
      ) : null}
    </main>
  );
}
