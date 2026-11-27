# BaseSaaS

Kit interno de partida para SaaS Brasil-first (`pt-BR`, `BRL`, PIX). Clone, preencha o env e escreva o domínio no padrão tenant-scoped.

Stack: Next.js 16 App Router, Turborepo, pnpm 10, Node 22, PostgreSQL 17, Drizzle, Better Auth, tRPC, Stripe no adapter local.

## Criar um produto em 15 minutos

O stack local inteiro (Postgres, migração, seed e o site) sobe no Docker. Nada de Node na máquina:

```bash
cp .env.example .env   # uma vez; gere BETTER_AUTH_SECRET (≥ 32)
docker compose up --build -d
```

O site fica em `http://127.0.0.1:3000` (ou na porta de `WEB_PORT` no `.env`). A conta de seed é `dev@example.com` / `senhasegura10`, org `demo`. Convite sai no log: `docker compose logs web`. Para parar: `docker compose down`.

O caminho com Node no host continua disponível para quem for editar o código:

```bash
# 1. clone este repo (não é um package publicado)
git clone <este-repo> meu-saas && cd meu-saas
nvm use          # .nvmrc = 22
corepack enable
pnpm install

# 2. env do clone — um projeto = um env (D25)
cp .env.example .env
# gere BETTER_AUTH_SECRET (≥ 32) e troque APP_ID / APP_NAME / APP_URL

# 3. banco + kernel
pnpm db:up
pnpm db:migrate
pnpm db:seed                 # opcional: dev@example.com / senhasegura10 / org demo
pnpm bootstrap:admin         # opcional: PLATFORM_ADMIN_EMAIL + PASSWORD no env

# 4. app
pnpm dev                     # http://127.0.0.1:3000
```

Depois:

1. Grep `APP_ID`, `APP_NAME` e os preços em `packages/billing/src/plans.ts`.
2. Em `/admin`, ligue e-mail e pagamentos **já configurados no env** e ajuste nome, preço e limites dos planos em `/admin/plans` (a página pública `/pricing` reflete na hora; o valor cobrado vem do Price na Stripe).
3. Escreva o domínio do produto no padrão tenant-scoped (skill `create-feature`).

Criar conta (senha ≥ 10) → organização → app. Convites em Membros; o convidado aceita em `/accept-invite/[id]`. O switcher chama `setActive`. Org nova entra em trial starter (14 dias); o 4º membro no starter é recusado no servidor.

Cobrança: `/app/settings/billing`. Webhook: `POST /api/stripe/webhook` (corpo cru). Sucesso do Checkout **não** libera plano.

## Scripts

| Comando | Função |
|---|---|
| `pnpm dev` | Next em `127.0.0.1:3000` |
| `pnpm check` | Typecheck |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Playwright (landing, signup, isolamento, support, webhook) |
| `pnpm db:up` / `db:migrate` / `db:seed` | Postgres local (porta 5433) |
| `pnpm bootstrap:admin` | Promove `PLATFORM_ADMIN_EMAIL` a `super_admin` |

## Integrações

`/admin` é o painel do clone: visão, contas, organizações e configurações. E-mail é um transporte (`log` / Resend / SMTP). Pagamentos aceitam vários ao mesmo tempo (Stripe cartão + PIX). Chaves só no env.

Host: Node + Postgres. Guia oficial: `docs/deploy-railway.md`. LGPD: `docs/lgpd.md`. Super-admin: `docs/platform.md`. Agentes: `AGENTS.md`.

Manus, `template.json` e `server/_core` **não** existem neste repositório e não devem ser reintroduzidos. stripe-kit **não** é dependência.
