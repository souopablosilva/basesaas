import { env } from "@saas/env";
import type { Metadata } from "next";
import Link from "next/link";
import { REPO_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "Kernel aberto para o seu próximo SaaS",
  description:
    "Login, organizações, cobrança e LGPD prontos e testados. Clone o repositório, troque a marca e escreva só o domínio. Gratuito — se ajudar, pague um café.",
};

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

const icons = {
  lock: "M7 11V7a5 5 0 0 1 10 0v4 M5 11h14v10H5z M12 15v3",
  building: "M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-4h6v4 M9 10h.01 M15 10h.01 M9 14h.01 M15 14h.01",
  card: "M2 8h20 M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M6 15h4",
  mail: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z M3 7l9 6 9-6",
  activity: "M3 12h4l3 8 4-16 3 8h4",
  terminal: "M4 17l6-5-6-5 M12 19h8",
  shield: "M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6z M9 12l2 2 4-4",
  key: "M14 10a4 4 0 1 0-4 4c.5 0 1-.1 1.4-.3L13 15h2v2h2v2h3v-3l-5.7-5.7c.2-.4.3-.9.3-1.3z M15.5 8.5h.01",
};

const metrics = ["TypeScript strict", "87 testes", "12 specs E2E", "Migrações Drizzle", "LGPD pronta"];

const features = [
  {
    icon: icons.lock,
    title: "Autenticação completa",
    body: "E-mail e senha, código, link mágico, Google e passkey. Permissão checada no servidor, nunca no proxy.",
  },
  {
    icon: icons.building,
    title: "Multi-tenancy real",
    body: "Organização, convite e papéis. O dado de um workspace não aparece no outro — o middleware de tenant garante.",
  },
  {
    icon: icons.card,
    title: "Assinatura pronta",
    body: "Stripe com cartão e PIX, webhook com assinatura, ledger em duas fases. Sucesso de Checkout não libera plano.",
  },
  {
    icon: icons.mail,
    title: "E-mails transacionais",
    body: "Boas-vindas, código, senha, convite e recibo com React Email. Resend ou SMTP; sem provedor, cai no log.",
  },
  {
    icon: icons.activity,
    title: "Observabilidade",
    body: "Sentry e PostHog entram quando o env tem a chave. Sem chave, nada é enviado para fora.",
  },
  {
    icon: icons.key,
    title: "Painel de plataforma",
    body: "/admin com clientes, cobrança, integrações e acompanhamento read-only com motivo e TTL de 30 minutos.",
  },
  {
    icon: icons.shield,
    title: "LGPD desde o dia um",
    body: "Consentimento no cadastro, exclusão de conta com anonimização e cookies com política única.",
  },
  {
    icon: icons.terminal,
    title: "Feito para agentes",
    body: "AGENTS.md e skills dizem ao agente como criar domínio, migrar o banco, revisar segurança e publicar.",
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
    title: "Escreva o domínio",
    body: "Tabela com organizationId, procedure no escopo da sessão e tela. A skill create-feature guia o agente.",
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
    a: "Precisa conversar com o agente e usar o terminal. O kernel já traz login, organização e e-mail. O agente escreve o domínio no padrão tenant-scoped.",
  },
  {
    q: "Cada SaaS é uma cópia?",
    a: "Sim. Clone este repositório, troque APP_ID, a marca e os planos. Não há pacote compartilhado nem update automático.",
  },
  {
    q: "Consigo cobrar assinatura?",
    a: "Sim. Stripe com cartão (assinatura mensal) e PIX (1 ano à vista), portal do cliente e webhook com ledger. Os planos aparecem na página pública de preços do seu clone.",
  },
  {
    q: "Onde ficam as chaves?",
    a: "Só no env do deploy. O painel /admin liga o que já está configurado. Nada de chave no banco nem em variável NEXT_PUBLIC.",
  },
  {
    q: "Consigo colocar no ar com domínio próprio?",
    a: "Sim. O guia em docs/deploy-railway.md cobre Postgres, APP_URL em https e o domínio próprio. O health check é GET /api/health.",
  },
];

export default function HomePage() {
  return (
    <main className="wide stack">
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="stack">
          <p className="hero-badge">Kernel aberto · Brasil-first</p>
          <h1>Seu agente escreve o produto. {env.APP_NAME} já resolve a base.</h1>
          <p className="hero-lead">
            Login, organizações, isolamento, cobrança e e-mail prontos e testados. Você troca a marca e começa
            pelo domínio, sem refazer a fundação.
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

      <section className="stack showcase">
        <h2>O painel que o seu cliente nunca vê, pronto</h2>
        <p className="muted">
          Plataforma com visão dos clientes, estado da cobrança e acompanhamento somente leitura. O workspace
          tem equipe, organização, cobrança e conta — tudo com isolamento por organização.
        </p>
        <figure className="shot">
          <figcaption className="shot-bar">
            <span />
            <span />
            <span />
            <em>app/admin</em>
          </figcaption>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/screens/admin.png" alt="Painel da plataforma com visão dos clientes e da cobrança" />
        </figure>
        <figure className="shot">
          <figcaption className="shot-bar">
            <span />
            <span />
            <span />
            <em>app/equipe</em>
          </figcaption>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/screens/members.png" alt="Tela de equipe com convite por e-mail e papéis" />
        </figure>
      </section>

      <section className="stack">
        <h2>Tudo que um SaaS precisa, no dia um</h2>
        <div className="plans">
          {features.map((feature) => (
            <article className="plan feature" key={feature.title}>
              <p className="feature-icon">
                <Icon path={feature.icon} />
              </p>
              <h3>{feature.title}</h3>
              <p className="muted">{feature.body}</p>
            </article>
          ))}
        </div>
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

      <section className="cta-band stack">
        <h2>Comece pelo domínio, não pela fundação</h2>
        <p className="muted">Clone agora e tenha auth, organizações, cobrança e e-mail funcionando em minutos.</p>
        <p className="row">
          <Link className="button" href="/sign-up">
            Criar conta
          </Link>
          <a className="button ghost" href={REPO_URL} target="_blank" rel="noreferrer">
            Ver no GitHub
          </a>
        </p>
      </section>
    </main>
  );
}
