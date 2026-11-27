# BaseSaaS — kit interno de partida para SaaS Brasil-first

| Campo | Valor |
|---|---|
| **Título** | BaseSaaS: starter kit privado para produtos SaaS de Pablo Silva |
| **Autor** | Pablo Silva (kit interno) + agentes de código |
| **Data** | 2026-09-05 |
| **Status** | Draft |
| **Público** | Pablo Silva + agentes de código (Grok, Cursor, Codex, Claude) |
| **Workspace** | `/Users/pablosilva/Programming/repos/basesaas` (vazio no momento desta redação) |
| **Licença** | Repositório privado, `UNLICENSED` (não publicado; não é MIT) |
| **Idioma do kit** | Português para docs de agentes e UI; identificadores técnicos em inglês |

---

## Overview

Pablo reconstrói login, multi-tenant, billing, e-mail, segurança e banco a cada ideia de SaaS. Os produtos atuais (`gestor-de-lives`, `lumen-barbearia-saas`, `trama-editorial`, `o-trader-ganhador`) nasceram do template Manus `web-db-user` (Vite + Express + tRPC + Drizzle) e cada um reimplementou o kernel com variações: MySQL vs Postgres, sessões `scrypt`+`jose`, papéis, entitlements, convites Resend. O resultado é tempo de agente gasto em infraestrutura, não em domínio.

Este documento define **BaseSaaS**: um monorepo clonável, opinionado e testado, com a **mesma cobertura de núcleo** que o [Arki](https://www.usearki.dev/) descreve (auth, PIX/cartão, tenancy, e-mail, landing SEO, docs para IA), mas alinhado aos sistemas que Pablo já opera. A matriz Arki é intenção de cobertura, **não** plano de testes — revalidar o site na implementação. A recomendação é **opção C**: Turborepo + pacotes compartilhados (`db`, `auth`, `billing`, `email`, `ui`, `api`) + app **Next.js 16** App Router, consumindo `@souopablosilva/stripe-kit@0.1.1` como pacote externo e um adapter Stripe local para Customer reutilizável e PIX. Auth via **Better Auth** (orgs, 2FA, OAuth opcional, magic link). Banco **PostgreSQL + Drizzle**. Produtos existentes **não** migram no v1.

O ponto do produto não é um marketplace. É um ponto de partida em que um agente clona o repo, troca `APP_ID`/marca/planos e começa a escrever o domínio — copiando o sample `notes`, que já é tenant-scoped, cobrado e testado.

---

## Background & Motivation

### Dor

Cada novo SaaS hoje exige reimplementar:

- autenticação (cookie, hash, reset, OAuth Manus leftover);
- organizações, convites, troca de workspace;
- isolamento de dados no servidor;
- catálogo de planos, quotas, webhooks Stripe, PIX;
- templates de e-mail, landing, dark mode, Sentry.

Agentes repetem esse trabalho com deriva: Lumen tem o kernel mais completo (`server/localAuth.ts`, `server/tenant.ts`, `server/entitlements.ts`); Gestor tem o plano de tenancy mais explícito (`MULTI_TENANT_SAAS_PLAN.md`) e Postgres; Trama tem Resend + convites + super-admin bootstrap; Trader Ganhador já consome `stripe-kit`. Nada disso está empacotado para o *próximo* produto.

### Estado atual dos sistemas citados

| Sistema | Stack | Banco | Auth | Tenancy / billing | Lição para o kit |
|---|---|---|---|---|---|
| **gestor-de-lives** | Vite 7 + Express 4 + tRPC 11 + Drizzle + wouter + pnpm | Postgres 17 (migrou do MySQL; schema ainda usa aliases `mysqlTable`/`int`); pool `max: 3` serverless / `8` long-running em `server/db/connection.ts` | Cookie admin custom (`server/localAdminAuth.ts`, `server/domains/identity/session.ts`) | `organizationId` em tabelas operacionais; `OrganizationScope` em `server/domains/shared/tenant-scope.ts`; regressão `server/tenantIsolationGuards.test.ts` (lê repositórios e exige `scope.organizationId`); super-admin via `accountType`, sem membership | Isolamento server-side, índices `(organizationId, …)`, papéis plataforma vs org |
| **lumen-barbearia-saas** | Mesmo template Manus; MySQL | MySQL | `scrypt` + `jose` JWT em cookie httpOnly, sessão 30 dias (`server/localAuth.ts`) | `requireTenantAccess` + RBAC `AccountRole`; impersonation read-only (`supportSessionId`); `requirePlatformAdmin`; entitlements starter/growth/scale com overrides/quotas | Kernel de autorização e entitlements a generalizar |
| **trama-editorial** | Mesmo template; MySQL; Resend | MySQL | Credenciais locais + convites por token | `accountInvitations`, bootstrap de super-admin por env, cron | E-mail transacional, convite, seed de admin |
| **stripe-kit** `0.1.1` | Pacote ESM server-only, GitHub Packages | Nenhum (proibido) | N/A | Primitivas Stripe; metadata `app_id`, `user_id`, `billing_subject_id`, `contract_version` | Fronteira rígida: kit ≠ catálogo ≠ DB ≠ entitlements |
| **o-trader-ganhador** | Template Manus; consome stripe-kit | MySQL | Manus + local | `registerStripeEvent` atômico; `server/products.ts` local; webhook raw body | Padrão de consumo do kit |
| **Stripe Utils** (Ruby, local) | Scripts operacionais | N/A | N/A | Migração de subscriptions, map de plans, delete de customers | Operação humana; **não** entra no kit |

Todos os apps Manus compartilham `template.json` id `web-db-user`, leftover OAuth em `server/_core/oauth.ts`, e o mesmo `packageManager: pnpm@10.4.1`. Gestor já prova que Postgres + Drizzle funciona nesse universo. Lumen já prova um modelo de entitlements versionado. stripe-kit já prova a fronteira de billing.

### Por que não só “comprar o Arki”

Arki cobre o mesmo problema (login, PIX, tenancy, e-mail, landing, docs para Cursor/Codex/Claude) numa stack Next.js 15 + Turborepo + AuthJS/Better Auth + Postgres. O kit interno ainda vale a pena porque:

1. Precisa consumir `@souopablosilva/stripe-kit` e o modelo de entitlements do Lumen, não um billing genérico acoplado à AbacatePay.
2. Precisa copiar as regras de isolamento já escritas em português nos produtos reais (`MULTI_TENANT_SAAS_PLAN.md` §5: *nunca* autorizar com `organizationId` vindo do cliente).
3. Precisa de impersonation **somente leitura** (Lumen), LGPD (exclusão de conta), pt-BR/BRL como default, e AGENTS.md no estilo stripe-kit.
4. Não precisa de 40 temas, Himetrica, nem apps de exemplo (eventos, chat IA).

---

## Goals & Non-Goals

### Goals (v1)

- Clonar/forkar este repo e ter, no primeiro dia: auth, orgs, isolamento, billing Stripe, e-mail, landing, app shell, dark mode, CI, docs de agente.
- Agentes escrevem domínio (tabelas + procedures + UI) copiando `notes`, sem reabrir auth/billing.
- Paridade funcional com o núcleo do Arki listado abaixo, sem copiar temas/exemplos.
- Brazil-first: `pt-BR`, `BRL`, `America/Sao_Paulo`, PIX Stripe **feature-flagged** (invite-only na conta BR) + adapter local, notas LGPD.
- Testes que **provam** leitura cruzada entre tenants falhar, webhook com assinatura inválida falhar, e feature cobrada bloquear no plano free.
- **Zero Manus** no kit e em qualquer produto migrado para este padrão (D23).

### Non-goals (v1)

- 40 temas; marketplace; venda do kit.
- AbacatePay como caminho obrigatório.
- Apps de exemplo estilo Arki (gerenciador de eventos, chat IA).
- Domínio customizado por tenant, SSO/SAML/SCIM.
- Himetrica, Umami, GA4 como dependência dura (PostHog opcional; Sentry sim).
- Microserviço central de pagamentos.
- Inventar outro `localAuth.ts` (scrypt+jose) se Better Auth cobrir orgs/2FA/OAuth/magic link.
- Qualquer artefato da plataforma Manus (template `web-db-user`, OAuth Manus, `server/_core` de sandbox, `openId`, MySQL de template, `vite-plugin-manus-runtime`). Manus é legado. Não portar, não encapsular, não deixar “desativado”.

### Paridade Arki — cobertura v1

| Capacidade Arki | BaseSaaS v1 |
|---|---|
| Auth (OAuth, 2FA, baixo atrito) | Better Auth: e-mail/senha, Google **se env presente**, magic link, TOTP + backup codes, reset, logout |
| Stripe + PIX BR | `packages/billing` (Customer, Checkout, HMAC, portal, ledger); PIX one-shot; AbacatePay stub |
| Postgres + Drizzle + migrações | Sim; sem MySQL |
| Multi-tenancy (convite, join, switch, isolamento) | Plugin `organization` + middleware próprio + testes |
| Landing SEO | App Router: `/`, `/pricing`, `/privacy`, `/terms` |
| E-mail / templates | Resend + React Email (convite, reset, magic link, recibo) |
| Analytics | PostHog opcional via env; sem Himetrica |
| Monitoramento | Sentry |
| Docs pesquisáveis | `docs/` + `AGENTS.md`; busca simples no app `/docs` se barato, senão Markdown no repo |
| Responsivo | App shell + landing mobile-first |
| Tipado e testado | TypeScript strict, Vitest, Playwright smoke |
| Temas | **Um** tema profissional + dark mode (CSS variables shadcn) |
| Deploy docs | Railway (web + Postgres) |
| Dark mode | `next-themes` |
| Otimizado para IA | `AGENTS.md`, `.cursor/rules`, `CLAUDE.md`, estrutura rígida |
| TypeScript everywhere | Sim |

---

## Key Decisions

| # | Decisão | Escolha | Rationale |
|---|---|---|---|
| D1 | Forma do repo | **C**: Turborepo + `packages/*` + `apps/web` Next.js App Router | SEO/marketing nativos, ecossistema de agentes 2026, kernel extraível. Não migrar produtos velhos. |
| D2 | Runtime / package manager | **Node 22 + pnpm 10 + Turborepo + Next.js 16** (`apps/web/proxy.ts`). Bun não é runtime primário | Casa com stripe-kit, Lumen, Gestor, Trader (`engines.node >=20/22`, `pnpm@10`). Next 16 é a linha única: Better Auth já documenta `proxy` no lugar de `middleware`. Pin exact `next` / `better-auth` / `@better-auth/drizzle-adapter` no `package.json` na implementação (não deixar range 15-ou-16). |
| D3 | Banco | **PostgreSQL 17 only** + Drizzle + migrações versionadas | MySQL do Manus é dívida. Índices compostos; pool `max: 8` no Railway. |
| D4 | IDs | **`uuid` em todas as PKs/FKs** (`advanced.database.generateId: "uuid"` + `uuid().defaultRandom()`). Não cuid, não nanoid, não `int` | Uma estratégia só. Stripe metadata / `billing_subject_id` continuam `string` (UUID serializado). |
| D5 | Auth | **Better Auth** (`drizzleAdapter` provider `pg`) + plugins `organization`, `twoFactor`, `magicLink`, `admin`, `nextCookies`. Google **somente se** `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` existirem | Cobre orgs/2FA/magic link sem copiar `localAuth.ts`. Clone sobe sem OAuth. Piso de API exigido: `organizationHooks`, `adminRoles`, `getSession({ query: { disableCookieCache: true } })`. |
| D6 | Organização ativa | Membership: `activeOrganizationId` na sessão, switch **somente** via `organization.setActive`. **Support:** o tenant key é o `organizationId` da linha `supportSessions` (cookie), **não** `activeOrganizationId`. Super-admin **não** chama `setActive` (plugin rejeita non-member) | Espelha Lumen `requireTenantAccess({ accountId })`. `/admin` não exige membership. |
| D7 | Papéis v1 | Plataforma: `user.role = "super_admin"` (plugin `admin`). Org: `owner` / `admin` / `member`. Support: cookie próprio, `mode = read_only` | Contrato Better Auth. `/admin` **não** exige membership de org. |
| D8 | API de domínio | **tRPC 11** em `packages/api`, montado em `apps/web/app/api/trpc`, transformer **SuperJSON** (Lumen/Gestor) | Webhook Stripe **não** passa por tRPC. Auth **não** passa por tRPC. |
| D9 | Billing primitives | **`packages/billing`** fala com a SDK Stripe: metadata, verify HMAC, Customer estável, Checkout (cartão + PIX), portal, ledger duas fases. **Não** depende de stripe-kit | Customer reutilizável e PIX são do kernel. stripe-kit fica fora (e tende a ser descontinuado). |
| D10 | Sujeito de cobrança | `billing_subject_id` = `organizationId`. Webhook resolve **só** por `event.data.object.metadata.billing_subject_id` (nunca por `client_reference_id`, que no kit 0.1.1 é o user) | Portal bloqueado até existir `organizationBilling.stripeCustomerId`. |
| D11 | PIX | **Contrato B:** 1 ano à vista em growth/scale. Prices **one-time** `STRIPE_PRICE_GROWTH_PIX` / `STRIPE_PRICE_SCALE_PIX` (BRL). Cartão usa `STRIPE_PRICE_*` **recurring** (mensal). `method=pix` rejeitado se flag off ou `planKey=starter`. Webhook → `active`, `stripeSubscriptionId=null`, `currentPeriodEndsAt=now+1y` | Stripe recusa Price recorrente em `mode: payment`. Um env `*_YEARLY` não serve aos dois modos. |
| D12 | Entitlements | `plano ativo + overrides` + quotas. **Sem add-ons no v1** (sem tabela `organizationAddons`) | Generaliza Lumen (`resolveEntitlementValues`) cortando a dimensão que o starter não usa. Catálogo TS (`ENTITLEMENT_CATALOG`) é a fonte; `ensureEntitlementCatalog()` faz upsert nas tabelas `planDefinitions` / `planVersions` / `planEntitlements`. |
| D13 | E-mail | Catálogo de provedores (`log` / `resend` / `smtp`) + React Email; `from` configurável. Auth throttle = Better Auth `rateLimit.storage: "database"` (tabela gerada `rateLimits`). Convites/e-mail = `rateLimitWindows` (política Gestor), **tabelas separadas** | Kernel não assume um único SMTP. In-memory do BA é inútil em processo efêmero. Não misturar `consume` do BA com janelas de convite. |
| D14 | UI | shadcn/ui + Tailwind v4 + `next-themes`; **um** tema (zinc/neutral profissional) | Arki tem 40 temas — custo de manutenção inútil para kit pessoal. |
| D15 | Deploy | Kernel = **Node 22 long-running + Postgres via `DATABASE_URL`**. Railway é o guia oficial (`railway.json`, `docs/deploy-railway.md`), não uma dependência de código | Qualquer host que injete `PORT`, `DATABASE_URL` e o health `/api/health` serve. Sem SDK Railway. |
| D16 | Idioma | Docs de agentes e copy de UI em **português**. Código, tabelas, env, tipos em **inglês** | stripe-kit e o-trader-ganhador já documentam agentes em PT. |
| D17 | Sample de domínio | Tabela `notes`: CRUD tenant-scoped no PR 6; quota/módulo no PR 7; teste de support session no PR 12 | Padrão copiável; PRs independentes. |
| D18 | Observabilidade | Sentry se DSN presente; PostHog opcional; logs JSON sem PII | Sem Himetrica no v1. |
| D19 | Produtos antigos | O kit é para SaaS novos e para migrar Lumen, Trama e Trader. Não há requisito de compatibilidade com stacks anteriores | Extração de ideias (entitlements, isolamento, Resend), não rewrite in-place. |
| D20 | Cookie cache | `cookieCache` pode ficar ligado para chrome RSC/marketing. `tenantProcedure` e `platformProcedure` chamam `auth.api.getSession({ headers, query: { disableCookieCache: true } })` | Cache de 5 min deixaria membership revogada e support session revogada válidas. |
| D21 | Ledger de webhook | Uma transação: `INSERT … ON CONFLICT DO NOTHING` + `SELECT … FOR UPDATE` na linha; apply; `status=processed`. Se já `processed` → 200. Vitest: duas corrotinas no mesmo `evt_` aplicam uma vez | Sem lock, dois retries Stripe double-apply. `ON CONFLICT DO NOTHING` não devolve a linha existente. |
| D22 | Trial / grant PIX | Enforcement **no request**. Step 3 do helper: `currentPeriodEndsAt != null && currentPeriodEndsAt <= now && stripeSubscriptionId == null`. Trial recém-criado (`period` null) **não** casa. | Em JS `null <= Date` é `true`; em SQL `NULL <= now()` é unknown. Sem o `IS NOT NULL`, todo trial vira `past_due`. |
| D23 | Manus | **Proibido.** Lista de banimento abaixo. AGENTS.md recusa PRs que reintroduzam esses artefatos | Runtime, OAuth, storage e LLM da Manus são plataforma de preview, não produto. |
| D24 | Secure by design | Defaults inseguros são bugs. Headers (`@saas/security`), cookies Lax/httpOnly, env fail-closed, proxy sem authz, tenant só da sessão, webhook raw+assinatura. Dev bind `127.0.0.1` | Segurança não é um PR no fim: o clone já nasce fechado. |
| D25 | Segredos por deploy | `RESEND_API_KEY`, `SMTP_*`, Stripe, `DATABASE_URL`, `BETTER_AUTH_SECRET` **só** no env do serviço (ou `.env` local). Sem campo no painel, sem ciphertext no Postgres | Um clone = um projeto = um env. |
| D26 | Integrações selecionáveis | Catálogo por capacidade. **`single`** (e-mail: um transporte) ou **`multiple`** (pagamentos: Stripe cartão + Stripe PIX + outro PSP ao mesmo tempo). `/admin` liga os **configurados**. Preferência = linhas em `platform_integration_selections` `(capability, provider_id, enabled)`. Segredos só no env (D25) | Um clone pode aceitar cartão e PIX juntos. Não existe “o” provedor de pagamento. |

### D23 — Banimento Manus (não copiar, não “desativar”)

Os produtos atuais nasceram do template Manus `web-db-user`. Ideias úteis (isolamento, entitlements, convite Resend) ficam. A plataforma Manus não entra no kit nem volta na migração.

| Artefato | Onde está hoje | Destino |
|---|---|---|
| `template.json` (`web-db-user`) | Lumen, Trama | Não existe no kit |
| `vite-plugin-manus-runtime`, `.manus-logs`, hosts `*.manus.computer` | `vite.config.ts`, `package.json` | Vite nem entra; plugin banido |
| `server/_core/oauth.ts` + cookie `SameSite=None` (iframe Manus) | Lumen/Trama `_core` | Better Auth, `SameSite=Lax` |
| `server/_core/{sdk,llm,heartbeat,notification,storageProxy,imageGeneration,voiceTranscription,dataApi,map}.ts` | Lumen/Trama | Não portar. LLM de produto, se houver, é SpaceXAI/outro, não `forge.manus.im` |
| `server/_core/types/manusTypes.ts` | Lumen/Trama | Não existe |
| Coluna `users.openId`, `loginMethod: "manus"` | schema + testes | UUID Better Auth; sem `openId` |
| Rota `/manus-storage/*` | `storage.ts`, `storageProxy.ts` | S3/R2 com URL assinada, path do produto |
| Comentários `*.manus.space` em `shared/const.ts` | Lumen/Trama | Cookie do próprio domínio |
| MySQL / `mysql2` / aliases `mysqlTable = pgTable` | Lumen, Trama | Postgres 17 only |
| `streamdown` e helpers Manus de preview | template | Não é dependência do kit |

Regra para agente: se o arquivo, env, host ou coluna contém `manus`, não entra no PR. Extração de padrão lê o código antigo e **reescreve** no kernel; não move o arquivo.

---

## Proposed Design

### 1. A bifurcação de stack

```mermaid
flowchart TD
  subgraph atuais [Ideias extraidas - nao copiar stack]
    L[Lumen entitlements + tenant]
    T[Trama Resend]
    TG[Trader stripe-kit]
  end

  subgraph opcoes [Opcoes avaliadas]
    A[A: Next.js App Router monolitico]
    B[B: Vite + Express + tRPC como Manus]
    C[C: Turborepo + packages + Next.js]
  end

  atuais --> C
  C --> WEB[apps/web Next.js]
  C --> PKG[packages db auth billing email ui api]
  PKG --> SK["@souopablosilva/stripe-kit externo"]
```

**Recomendação: C.**

- **A** (Next.js monolítico) acerta SEO e o ecossistema de agentes, mas mistura kernel e app. Na primeira customização o clone vira um snowflake e o próximo SaaS copia o snowflake.
- **B** (manter Vite+Express+tRPC) minimiza atrito com o template Manus. Perde landing SEO de verdade, App Router, metadata, OG, sitemap, e o corpus de exemplos Next.js que os modelos viram em 2026. O próprio usuário apontou o Arki.
- **C** entrega o App Router onde ele importa (marketing + auth pages + app shell) e pacotes onde o kernel precisa ser difícil de violar. stripe-kit permanece externo, como o próprio `stripe-shared-architecture.md` recomenda para 2–5 SaaS no mesmo stack.

Não usamos Bun como package manager. Arki anuncia Bun; a casa de Pablo é pnpm + Node 22 (Trader exige `>=22`; stripe-kit `>=20`).

**Pins de implementação (linha única, sem “15 ou 16”):** Next.js **16** App Router + `apps/web/proxy.ts`; TypeScript 5.9; Zod 4; Tailwind 4; tRPC 11; Drizzle atual; Vitest; Playwright. `better-auth` e `@better-auth/drizzle-adapter` pinados à versão exata que o `pnpm add` resolver no PR 3, desde que exponha `organizationHooks`, `admin({ adminRoles })` e `getSession({ query: { disableCookieCache: true } })`.

### 2. Layout do monorepo

Estrutura rígida. Agentes **não** criam `server/` na raiz nem tabelas fora de `packages/db`.

```text
basesaas/
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── LICENSE                    # UNLICENSED (repo privado; não publicar)
├── package.json               # scripts turbo: dev, check, test, build, db:*
├── pnpm-workspace.yaml
├── turbo.json
├── docker-compose.yml         # postgres:17
├── .env.example
├── .npmrc                     # só registry @souopablosilva; SEM token
├── .github/workflows/ci.yml
├── .cursor/rules/
│   ├── 010-architecture.mdc
│   ├── 020-tenancy.mdc
│   ├── 030-billing.mdc
│   └── 040-dont.mdc
├── apps/
│   └── web/                   # Next.js App Router — único app no v1
│       ├── app/
│       │   ├── (marketing)/   # /, /pricing, /privacy, /terms
│       │   ├── (auth)/        # /sign-in, /sign-up, /reset, /two-factor, /accept-invite
│       │   ├── (onboarding)/  # layout fino; página em (onboarding)/app/onboarding → URL /app/onboarding
│       │   ├── (app)/         # também aninha um segmento app/ para o prefixo /app
│       │   │                  # (app)/app/{page,notes,...} — gated; NÃO contém app/onboarding
│       │   ├── (platform)/    # /admin/* — super_admin
│       │   ├── api/auth/[...all]/route.ts
│       │   ├── api/trpc/[trpc]/route.ts
│       │   └── api/stripe/webhook/route.ts
│       ├── proxy.ts           # Next 16 — só cookie presente vs ausente
│       └── e2e/
├── packages/
│   ├── env/                   # Zod parse de process.env
│   ├── db/                    # schema Drizzle, client, migrations
│   ├── auth/                  # betterAuth() + permissions AC
│   ├── api/                   # tRPC router, tenantProcedure, notesRouter
│   ├── billing/               # stripe-kit consumer, entitlements, providers
│   ├── email/                 # Resend + templates React Email
│   ├── ui/                    # shadcn primitives
│   └── config/                # tsconfig.base, eslint, tailwind preset
├── docs/
│   ├── architecture.md
│   ├── tenancy.md
│   ├── billing.md
│   ├── lgpd.md
│   ├── deploy-vercel.md
│   └── deploy-railway.md
└── scripts/
    ├── seed.ts
    ├── bootstrap-super-admin.ts
    └── install-private-packages.sh
```

`pnpm-workspace.yaml`:

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

Convenção de imports: `@saas/db`, `@saas/auth`, `@saas/api`, `@saas/billing`, `@saas/email`, `@saas/ui`, `@saas/env`. O nome `@saas` é o namespace interno do clone; um produto novo pode grep-replace para `@lumenkit` etc., mas o default permanece estável.

### 3. App Router — mapa de rotas

| Rota | Grupo | Auth | Org |
|---|---|---|---|
| `/` `/pricing` `/privacy` `/terms` | marketing | pública | — |
| `/sign-in` `/sign-up` `/reset` `/two-factor` `/magic` | auth | visitante | — |
| `/accept-invite/[id]` | auth | sessão do e-mail convidado | — |
| `/app/onboarding` | **onboarding** (grupo irmão, **não** `(app)`) | sessão; **sem** org | criar org; se já tem org ativa ou support cookie → redirect `/app` |
| `/app` | app | sessão + (`activeOrganizationId` **ou** cookie `saas_support_session` válido) | senão redirect `/app/onboarding` (URL **fora** do layout gated → sem loop 302) |
| `/app/notes` | app | member **ou** support read-only | tenant via sessão **ou** cookie |
| `/app/settings/profile` | app | sessão | — (support: permitido, read-only) |
| `/app/settings/security` | app | sessão (2FA, sessões) | — |
| `/app/settings/organization` | app | owner/admin | org; support → 403 |
| `/app/settings/members` | app | owner/admin | org; support → 403 |
| `/app/settings/billing` | app | owner/admin | org; support → 403 |
| `/admin/orgs` | platform | `super_admin` | todas |
| `/admin/orgs/[id]/support` | platform | `super_admin` | abre support session read-only |

`proxy.ts` **só** verifica presença do cookie de sessão Better Auth para redirecionar `/app` → `/sign-in`. Não faz I/O de banco no edge.

Onboarding **não** vive sob `(app)/layout.tsx`. Grupo irmão `(onboarding)/app/onboarding/page.tsx` → URL `/app/onboarding`, layout fino (logo + form, sem sidebar). `(app)` **não** declara essa rota (colisão). Assim o 302 `/app/onboarding` **não** reentra no gate e não loopa.

`(app)/layout.tsx` usa `resolveAppGate` (mesmo helper do tRPC):

- sem sessão → `/sign-in`
- `supportSession` válido → shell (tenant = cookie; sem `setActive`)
- `activeOrganizationId` presente → shell
- senão → `/app/onboarding` (página do grupo irmão)

`(onboarding)/layout.tsx`:

- sem sessão → `/sign-in`
- `kind === "member" | "support"` → `/app` (já tem workspace)
- `needs-onboarding` → renderiza o form

Não usar “skip se `pathname === /app/onboarding`” dentro de `(app)`: o shell gated não deve envolver o create-org.

PR 11 cria os dois layouts. PR 12 liga o cookie e **proíbe** “super-admin support cai no onboarding”. Playwright (PR 15): signup sem org → **um** 302 para `/app/onboarding` e a página responde **200**.

### 4. Autenticação (Better Auth)

Não reinventar `hashPassword`/`signSession` de `lumen-barbearia-saas/server/localAuth.ts`. Better Auth já entrega e-mail/senha, verificação, reset, sessões revogáveis, OAuth, e os plugins pedidos.

```ts
// packages/auth/src/index.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { organization, twoFactor, magicLink, admin } from "better-auth/plugins";
import { db } from "@saas/db";
import * as schema from "@saas/db/schema";
import { sendEmail } from "@saas/email";
import { ac, owner, admin as orgAdmin, member } from "./permissions";

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: process.env.APP_NAME ?? "BaseSaaS",
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.APP_URL,
  trustedOrigins: [
    process.env.APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ].filter(Boolean) as string[],
  database: drizzleAdapter(db, { provider: "pg", schema, usePlural: true }),
  advanced: { database: { joins: true, generateId: "uuid" } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10, // mesma regra do Lumen
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({ template: "password-reset", to: user.email, url });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({ template: "verify-email", to: user.email, url });
    },
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    cookieCache: { enabled: true, maxAge: 60 * 5 }, // chrome apenas; ver D20
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 10,
    storage: "database", // tabela gerada `rateLimits` (CLI Better Auth). Não usar rateLimitWindows aqui.
  },
  plugins: [
    twoFactor({ issuer: process.env.APP_NAME ?? "BaseSaaS" }),
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        await sendEmail({ template: "magic-link", to: email, url });
      },
    }),
    organization({
      ac,
      roles: { owner, admin: orgAdmin, member },
      requireEmailVerificationOnInvitation: true,
      allowUserToCreateOrganization: true,
      organizationLimit: 5,
      membershipLimit: 50, // teto de segurança = scale; o limite comercial é limit.members via hook
      async sendInvitationEmail(data) {
        await sendEmail({
          template: "org-invite",
          to: data.email,
          orgName: data.organization.name,
          inviterName: data.inviter.user.name,
          url: `${process.env.APP_URL}/accept-invite/${data.id}`,
        });
      },
      organizationHooks: {
        afterCreateOrganization: async ({ organization, user }) => {
          await provisionOrganization(organization.id, user.id);
        },
        beforeCreateInvitation: async ({ organization }) => {
          await requireWithinLimit(organization.id, "limit.members", async () =>
            (await countMembersAndPendingInvites(organization.id)) + 1,
          );
        },
        beforeAddMember: async ({ organization }) => {
          await requireWithinLimit(organization.id, "limit.members", async () =>
            (await countMembersAndPendingInvites(organization.id)) + 1,
          );
        },
      },
    }),
    admin({ adminRoles: ["super_admin"] }),
    nextCookies(), // último
  ],
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const organizationId = await getInitialOrganizationId(session.userId);
          return { data: { ...session, activeOrganizationId: organizationId } };
        },
      },
    },
  },
});
```

`provisionOrganization` no v1 grava `organizationBilling` (`status: "trial"`, `trialEndsAt: now+14d`, `planKey: "starter"`). **Não** cria Stripe Customer aqui — Customer nasce no primeiro Checkout (`ensureStripeCustomer`). Placeholder no Stripe geraria Customers órfãos para orgs que nunca pagam.

**Capabilities do plugin `organization` que o v1 usa** (Better Auth docs):

- `create` / `update` / `delete` org; `checkSlug`; `setActive`; `list`.
- Convite: `inviteMember`, `acceptInvitation`, `cancelInvitation`, `rejectInvitation`, `listInvitations`.
- Membros: `listMembers`, `removeMember`, `updateMemberRole`, `leave`, `getActiveMember`.
- Roles default: `owner` (controle total, inclusive delete org), `admin` (tudo exceto delete org / transferir owner), `member` (leitura da org).
- Access control custom via `createAccessControl` — estendemos com recurso `note` e `billing`.
- Hooks `afterCreateOrganization` para provisionar trial local (sem Customer Stripe).
- `activeOrganizationId` na sessão. Switch só via `organization.setActive`.

**Não usamos no v1:** teams internas do plugin, dynamic access control, SSO/SCIM.

Passkeys (WebAuthn) entraram na v1.1 via `@better-auth/passkey`: registro e remoção em `/app/settings/profile`, login sem senha em `/sign-in`. A tabela `passkeys` segue o schema do plugin; `rpID`/`origin` derivam de `APP_URL`.

#### Fluxo de login com 2FA

```mermaid
sequenceDiagram
  actor U as Usuario
  participant W as apps/web
  participant BA as Better Auth
  participant E as Resend
  participant DB as Postgres

  U->>W: POST e-mail + senha
  W->>BA: signIn.email
  BA->>DB: verifica hash
  alt 2FA habilitado
    BA-->>U: redirect /two-factor
    U->>BA: TOTP ou backup code
  end
  BA->>DB: cria session + cookie httpOnly SameSite=Lax
  BA-->>W: Set-Cookie
  W-->>U: /app
```

Magic link e Google OAuth seguem o mesmo cookie de sessão. Reset de senha: token opaco, 30 min (Lumen usa 30 min em `requestPasswordReset`).

#### Super-admin — mapa de nomes (não copiar o string do Lumen)

| Sistema | Flag de plataforma | Membership de org |
|---|---|---|
| Lumen | `users.role = "admin"`; `requirePlatformAdmin` rejeita `!== "admin"`; script `--email/--name` + `LUMEN_SUPER_ADMIN_PASSWORD` | não exigida no gate de plataforma |
| Gestor | `localAdmins.accountType === "super_admin"` em `loadLocalAdminSession` | **não** exige membership; query de org é pulada |
| Trama | `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` no bootstrap | — |
| **BaseSaaS** | `users.role = "super_admin"` + plugin `admin({ adminRoles: ["super_admin"] })`; script lê `PLATFORM_ADMIN_EMAIL` + `PLATFORM_ADMIN_PASSWORD` (+ `--name`) | **não** exige membership para `/admin` (regra do Gestor, nome do Better Auth) |

Agentes que greparem Lumen por `role === "admin"` **não** devem reusar esse literal.

#### Support session (impersonation read-only)

Copia o espírito de Lumen `supportAccessSessions` (`drizzle/schema.ts`: `reason` varchar 500 NOT NULL, `mode` enum, TTL 30 min em `createSupportSession`), **sem** o modo `assisted_change`.

| Campo | Contrato v1 |
|---|---|
| `reason` | `varchar(500)` NOT NULL (mín. 6 chars, como Lumen) |
| `mode` | enum só `read_only` no v1 (coluna existe para não migrar se um dia houver assisted) |
| Cookie | nome `saas_support_session`; `httpOnly`; `SameSite=Lax`; `Secure` em prod; `Max-Age=1800`; valor = UUID da linha, **não** o org id |
| Binding | `createTRPCContext` lê o cookie, carrega a linha, exige `revokedAt IS NULL` e `expiresAt > now()`, e que `platformUserId === session.user.id`. O cliente **não** manda `supportSessionId` no input |
| Tenant key | `scope.organizationId` = **`supportSessions.organizationId`**. **Não** chamar `organization.setActive` (Better Auth recusa non-member). Super-admin sem membership entra em `/app/notes` só com o cookie |
| Authz | ator `{ kind: "support", membership: null, supportReadOnly: true }`; writes → `FORBIDDEN` “O acompanhamento permite apenas consulta.” Se **também** existir `activeOrganizationId` de um member-admin, exigir igualdade com a linha de support (defesa). Caso contrário ignorar `activeOrganizationId` |

Não usar o impersonation mutável do plugin `admin` no fluxo de suporte a cliente. `/app/*` sob support usa o cookie como única chave de tenant.

### 5. Multi-tenancy e isolamento

Princípio copiado de `MULTI_TENANT_SAAS_PLAN.md` §5 e da revisão `docs/architecture-multitenancy-performance-review.md`:

> Qualquer dado operacional pertence a uma organização. Nenhuma consulta pode retornar dados fora do escopo da organização ativa. Uma tela não pode receber `organizationId` livre do navegador como fonte de autorização.

```ts
// packages/db/src/scope.ts
export type OrganizationScope = { organizationId: string };
export type Membership = { organizationId: string; userId: string; role: "owner" | "admin" | "member" };
export type BillingStatus = "trial" | "active" | "past_due" | "canceled" | "suspended";

export type TenantActor =
  | { kind: "member"; membership: Membership; supportReadOnly: false }
  | { kind: "support"; membership: null; supportReadOnly: true };

const BILLING_OK_WHEN_PAST_DUE: Permission[] = ["workspace:view", "billing:manage"];

// packages/api/src/trpc.ts — ver appendix para createTRPCContext
export const tenantProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.supportSession) {
    const organizationId = ctx.supportSession.organizationId;
    const activeId = ctx.session.session.activeOrganizationId;
    if (activeId && activeId !== organizationId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Acompanhamento restrito à conta selecionada." });
    }
    const effectiveStatus = await effectiveBillingStatus(organizationId);
    const actor: TenantActor = { kind: "support", membership: null, supportReadOnly: true };
    return next({ ctx: { ...ctx, scope: { organizationId }, actor, effectiveStatus } });
  }

  const organizationId = ctx.session.session.activeOrganizationId;
  if (!organizationId) {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Selecione uma organização." });
  }
  const membership = await getMembership(ctx.session.user.id, organizationId);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "Conta não autorizada." });
  const effectiveStatus = await effectiveBillingStatus(organizationId);
  const actor: TenantActor = { kind: "member", membership, supportReadOnly: false };
  return next({ ctx: { ...ctx, scope: { organizationId }, actor, effectiveStatus } });
});

export function requirePermission(permission: Permission) {
  return tenantProcedure.use(async ({ ctx, next }) => {
    if (ctx.actor.supportReadOnly && permission !== "workspace:view") {
      throw new TRPCError({ code: "FORBIDDEN", message: "O acompanhamento permite apenas consulta." });
    }
    if (ctx.effectiveStatus === "suspended" && ctx.actor.kind !== "support") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Organização suspensa." });
    }
    if (
      (ctx.effectiveStatus === "past_due" || ctx.effectiveStatus === "canceled") &&
      !BILLING_OK_WHEN_PAST_DUE.includes(permission)
    ) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Atualize o plano para continuar." });
    }
    if (ctx.actor.kind === "member" && !roleHas(ctx.actor.membership.role, permission)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Permissão insuficiente para esta ação." });
    }
    return next();
  });
}

/** Sessão fresh, sem org. Só `user.role === "super_admin"`. */
export const platformProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.session.user.role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso de plataforma restrito." });
  }
  return next();
});
```

`notes.create` **não** recheca `supportReadOnly`: `requirePermission("notes:create")` já recusa o ator `support`. `billing.checkout` / `billing.portal` usam `requirePermission("billing:manage")` e **passam** em `past_due`/`canceled` (recuperação de trial). `suspended` só deixa `workspace:view` via support.

Regras inquebráveis (vão para `.cursor/rules/020-tenancy.mdc` e `AGENTS.md`):

1. Toda tabela de **domínio de tenant** tem `organizationId` **NOT NULL** + FK + índice composto `(organizationId, …)`.
2. **Exceções explícitas** (não são tabelas de domínio): `billingEvents.organizationId` nullable (webhook ainda não resolvido); `auditLogs.organizationId` nullable (ação de plataforma); `emailDeliveries.organizationId` nullable (reset/magic/verify de usuário, sem org). Ver resolver no §6.
3. Repositórios de domínio recebem `OrganizationScope` obrigatório; queries usam `eq(table.organizationId, scope.organizationId)`.
4. IDs de recurso (ex.: `noteId`) **nunca** são buscados sem o scope. `getNoteById(id)` sem org é proibido.
5. Routers tRPC **não** aceitam `organizationId` no input Zod de operações autenticadas. O scope sai da sessão.
6. Unicidades de negócio são por org (`unique(organizationId, slug)`), nunca globais — lição do Gestor (telefone/YouTube/PIX por campanha).
7. Teste de isolamento é critério de aceite de qualquer tabela nova (ver § Hello domain).

Gestor ainda tem `participants.organizationId` nullable (risco P1 na revisão de arquitetura). O kit **não** repete isso nas tabelas de domínio: `NOT NULL` desde a migration `0001`.

### 6. Billing

#### Fronteira stripe-kit vs `packages/billing`

Do `AGENTS.md` do stripe-kit e de `o-trader-ganhador/stripe-shared-architecture.md`:

| Fica no stripe-kit 0.1.1 | Fica no adapter local `packages/billing` | Fica no app |
|---|---|---|
| `createStripeClient` | `ensureStripeCustomer(org)` + persistir `stripeCustomerId` | Copy de `/pricing` |
| `createBillingMetadata` | `stripe.checkout.sessions.create` com `customer` (sem `customer_email` se customer existe) | Botão “Assinar” |
| `verifyWebhookEvent` | Ledger duas fases + map de eventos | Feature flags de UI do resumo |
| `createCustomerPortalSession` | Recusar portal se `stripeCustomerId` ausente | CTA portal |
| `getCheckoutReferences` / `getSubscriptionReferences` | PIX `payment_method_types: ["pix"]` se flag | IDs de preço no env |

**Não** vendorar o kit. Instalar `@souopablosilva/stripe-kit@0.1.1` via GitHub Packages, `.npmrc` sem token, `scripts/install-private-packages.sh` (padrão Trader).

`createCheckoutSession` do 0.1.1 **não é usado** no Checkout de organização: ele seta `customer_email` do ator e `client_reference_id = actor.id`, sem parâmetro `customer`. Dois owners da mesma org gerariam dois Customers. O adapter local chama a SDK `stripe` (já dependência do kit) com `customer: stripeCustomerId` e metadata do kit. Uma futura minor 0.2.0 no kit pode absorver `customerId?` e `paymentMethodTypes?`; **v1 não espera essa release**.

Envelope de metadata (kit aplica por último, caller não sobrescreve):

```text
app_id              = env.APP_ID          # ex. "basesaas" ou o slug do produto clonado
user_id             = session.user.id     # ator
billing_subject_id  = organizationId      # quem paga
contract_version    = "1"
plan_key            = "starter|growth|scale"   # extra permitido, não sensível
```

Proibido em metadata: e-mail, nome, CPF, cartão, `sk_`, `whsec_`.

#### Checkout e PIX

```mermaid
sequenceDiagram
  actor Owner as Owner da org
  participant App as apps/web
  participant Bill as packages/billing
  participant Kit as stripe-kit
  participant Stripe as Stripe
  participant WH as POST /api/stripe/webhook
  participant DB as billingEvents + subscriptions

  Owner->>App: Assinar plano Growth
  App->>Bill: createOrgCheckout({ planKey, organizationId from session })
  Bill->>Bill: autoriza owner/admin; ensureStripeCustomer
  Bill->>Kit: createBillingMetadata({ billingSubjectId: orgId })
  Bill->>Stripe: sessions.create({ customer, metadata })
  Stripe-->>Owner: URL hospedada
  Note over Stripe,WH: cartão subscription; PIX se STRIPE_PIX_ENABLED
  Stripe->>WH: event
  WH->>Kit: verifyWebhookEvent(rawBody, signature)
  WH->>DB: BEGIN; INSERT received; SELECT FOR UPDATE
  alt já processed
    WH->>DB: COMMIT
    WH-->>Stripe: 200
  else
    WH->>DB: apply + status=processed; COMMIT
  end
```

Regras Stripe PIX (docs oficiais; **não** verificado na conta Stripe do Pablo):

- Moeda `brl`; customer country BR.
- Checkout `mode: "payment"` (one-time). **Não** usar PIX em `mode: "subscription"`.
- One-time PIX em contas BR é **invite-only**. Flag `STRIPE_PIX_ENABLED` default `false`.
- Assinatura mensal/anual no cartão: `payment_method_types: ["card"]`.

**Contrato de produto PIX no v1 (único — opção B):** não existe pagamento avulso nem demo sem efeito.

| Campo | Valor após `checkout.session.completed` (mode=payment) ou `payment_intent.succeeded` |
|---|---|
| `planKey` | metadata `plan_key` (growth ou scale; starter PIX não existe) |
| `status` | `active` |
| `stripeSubscriptionId` | `null` |
| `currentPeriodEndsAt` | `now + 1 year` |
| Portal | recusa se `stripeSubscriptionId` é null (“plano PIX não é gerenciado no portal; pague de novo no vencimento ou mude para cartão”) |

`effectiveBillingStatus` para grant PIX (passo 3): **somente** se `currentPeriodEndsAt != null && currentPeriodEndsAt <= now && stripeSubscriptionId == null`. Trial com `currentPeriodEndsAt` null **não** entra aqui.

`/pricing` CTA: “Pagar 1 ano no PIX” só com `STRIPE_PIX_ENABLED`, só growth/scale. Price one-shot = `STRIPE_PRICE_GROWTH_PIX` / `STRIPE_PRICE_SCALE_PIX` (Prices Stripe **one-time** BRL, não os IDs recurring do cartão).

Implementação: mesmo adapter local, `payment_method_types: ["pix"]`, `expires_after_seconds`. Não espera stripe-kit 0.2.0.

#### Provider interface (AbacatePay opcional)

```ts
export type PaymentProvider = {
  id: "stripe" | "abacatepay";
  createCheckout(input: OrgCheckoutInput): Promise<{ url: string }>;
  parseWebhook(rawBody: Buffer, signature: string): Promise<NormalizedBillingEvent>;
};

export const providers: Record<string, PaymentProvider> = {
  stripe: stripeProvider,
  // abacatepay: abacatepayProvider // v1.1; stub no v1
};
```

Vários podem estar **enabled** ao mesmo tempo (`stripe` + `stripe_pix`; depois `abacatepay`). `/admin` é a fonte; `STRIPE_PIX_ENABLED` / `BILLING_PROVIDER` são fallback de env quando o painel ainda não escolheu. Stub AbacatePay lança “não implementado” com teste de contrato da interface — o app não importa SDK AbacatePay no v1. Checkout só oferece o método se o provedor estiver enabled **e** configurado.

#### Entitlements (Lumen generalizado)

De `lumen-barbearia-saas/server/entitlements.ts` + `docs/backend-first.md`, **sem add-ons no v1**:

```
plano ativo da org + overrides não revogados
        ↓
   resolveEntitlementValues()   // sem input.addons
        ↓
módulos boolean + limits quantity + quotas
        ↓
requireEntitlement / requireWithinLimit
UI só exibe o resumo; nunca decide
```

`ensureEntitlementCatalog()` (boot do processo, idempotente, como Lumen): upsert `ENTITLEMENT_CATALOG` e os três planos/versões a partir das constantes TS. A fonte de verdade para *quais* keys existem é o const; o SQL guarda os valores por versão para overrides e para o resolvedor não divergir em runtime.

Catálogo v1 do starter (o clone troca os keys):

```ts
export const ENTITLEMENT_CATALOG = [
  { key: "module.notes", valueType: "boolean", defaultValue: "true" },
  { key: "limit.members", valueType: "quantity", defaultValue: "3" },
  { key: "limit.notes", valueType: "quantity", defaultValue: "20" },
  { key: "quota.emails", valueType: "quota", defaultValue: "100" },
] as const;

export const PLAN_ENTITLEMENTS = {
  starter: { "module.notes": true, "limit.members": 3, "limit.notes": 20, "quota.emails": 100 },
  growth:  { "module.notes": true, "limit.members": 10, "limit.notes": 200, "quota.emails": 1000 },
  scale:   { "module.notes": true, "limit.members": 50, "limit.notes": 10_000, "quota.emails": 10_000 },
} as const;
```

Preços default em **centavos BRL** (espelho Lumen: starter 0, growth 9900, scale 19900) mapeados para `STRIPE_PRICE_*` no env — o código nunca hardcoda `price_xxx`.

`periodKey` de quota: `YYYY-MM` no fuso `organizationBilling.timezone` (default `America/Sao_Paulo`). Ex.: 5 de setembro 2026 23:00 BRT → `2026-09`. `quota.emails` conta linhas em `emailDeliveries` **ou** incrementa `usageCounters` na mesma transação do send.

```ts
/**
 * `nextTotal` = quantidade **depois** da mutação (`count + 1`).
 * Espelha Lumen `isWithinEntitlementLimit(values, key, requestedTotal)` → `requestedTotal <= limit`.
 * Passar o count atual permite o (limit+1)-ésimo insert.
 */
export async function requireWithinLimit(
  organizationId: string,
  featureKey: string,
  nextTotal: () => number | Promise<number>,
) {
  const values = await getOrganizationEntitlementValues(organizationId);
  const limit = values[featureKey];
  const requestedTotal = await nextTotal();
  if (typeof limit !== "number" || requestedTotal > limit) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "O limite do plano foi atingido.",
      cause: { upgrade: true, featureKey },
    });
  }
}
```

`requireEntitlement` continua boolean. Testes PR 7: org starter com **3** members (limite 3) — o 4º convite passa `nextTotal=4` e falha; org com 20 notes — o 21º create falha. `membershipLimit: 50` no plugin é só teto.

#### Trial e matriz de escrita (D22)

```ts
export function effectiveBillingStatus(row: OrganizationBilling, now = new Date()): BillingStatus {
  if (row.status === "suspended") return "suspended";
  if (row.status === "trial" && row.trialEndsAt != null && row.trialEndsAt <= now) return "past_due";
  // Grant PIX: period preenchido, sem subscription. Trial novo tem period NULL — não casar.
  if (
    row.stripeSubscriptionId == null &&
    row.currentPeriodEndsAt != null &&
    row.currentPeriodEndsAt <= now
  ) {
    return "past_due";
  }
  return row.status;
}
```

Vitest (PR 7): trial com `currentPeriodEndsAt = null` permanece `trial`; PIX com período no passado → `past_due`; PIX com período futuro → `active`.

Cron Vercel `0 8 * * *` (opcional) só persiste o flip e dispara e-mail.

| Status efetivo | `workspace:view` | writes de domínio (`notes:create`, …) | `billing:manage` |
|---|---|---|---|
| `trial` (ainda dentro de `trialEndsAt`) | sim | sim | sim |
| `active` (cartão **ou** PIX com `currentPeriodEndsAt` futuro) | sim | sim | sim |
| `past_due` (trial expirado, invoice falhou, **ou PIX anual vencido**) | sim | **não** | **sim** (Checkout/Portal de recuperação) |
| `canceled` | sim | **não** | **sim** |
| `suspended` (plataforma) | **não** (exceto support `workspace:view`) | não | não |

Enforcement está no bloco §5: `tenantProcedure` grava `effectiveStatus`; `requirePermission` permite só `workspace:view` + `billing:manage` em `past_due`/`canceled`.

#### Ledger duas fases (D21)

Não copiar o insert-first do Trader (`registerStripeEvent` que trata conflito como “já processado”). Schema:

```ts
status: "received" | "processed" | "failed"
receivedAt: timestamp notNull defaultNow
processedAt: timestamp           // só quando processed
lastError: varchar(500)
attemptCount: integer default 0
```

Algoritmo `processBillingEvent(event)` — **uma transação, lock da linha**:

```ts
await db.transaction(async (tx) => {
  await tx.insert(billingEvents).values({
    provider: "stripe",
    providerEventId: event.id,
    type: event.type,
    status: "received",
    organizationId, // metadata.billing_subject_id; pode ser null
    payloadHash,
  }).onConflictDoNothing();
  const [row] = await tx.select().from(billingEvents)
    .where(and(eq(billingEvents.provider, "stripe"), eq(billingEvents.providerEventId, event.id)))
    .for("update");
  if (row.status === "processed") return; // HTTP 200
  if (!organizationId) {
    await tx.update(billingEvents).set({ status: "failed", lastError: "no billing_subject_id" })
      .where(eq(billingEvents.id, row.id));
    captureSentry("billing.unresolved_subject");
    return; // HTTP 200 — malformado não retry
  }
  await applyOrganizationBilling(tx, organizationId, event);
  await tx.update(billingEvents).set({
    status: "processed", processedAt: new Date(), attemptCount: row.attemptCount + 1,
  }).where(eq(billingEvents.id, row.id));
});
```

`verifyWebhookEvent` roda **antes** da txn. Se `applyOrganizationBilling` lança: catch → `status=failed` + HTTP 500 (Stripe retry). O `FOR UPDATE` serializa dois deliveries do mesmo `evt_`: o segundo vê `processed` e sai.

Teste Vitest obrigatório no PR 8: `Promise.all([processBillingEvent(evt), processBillingEvent(evt)])` → `applyOrganizationBilling` **uma** vez; uma linha `processed`.

Eventos tratados e efeito em `organizationBilling`:

| Evento Stripe | Efeito |
|---|---|
| `checkout.session.completed` (mode subscription) | `stripeCustomerId`, `stripeSubscriptionId`, `planKey`, `status=active` |
| `checkout.session.completed` (mode payment, PIX) | `planKey` do metadata, `status=active`, `stripeSubscriptionId=null`, `currentPeriodEndsAt=now+1y` |
| `customer.subscription.updated` | map `active/trialing` → `active`; `past_due` → `past_due`; `canceled` → `canceled` |
| `customer.subscription.deleted` | `canceled` |
| `invoice.paid` | `active` + `currentPeriodEndsAt` (cartão) |
| `invoice.payment_failed` | `past_due` |
| `payment_intent.succeeded` (PIX) | mesmo grant anual; no-op se já `active` com o mesmo `planKey` e período futuro |

Webhook Next.js (`runtime = "nodejs"`). **Não** parser JSON no body. Sucesso do Checkout **não** libera produto. Preview Vercel: e2e de webhook usa Stripe CLI (`stripe listen`) ou fixture `evt_test_` (padrão Trader: `{ verified: true }` para IDs de teste); preview URLs não recebem webhooks reais.

### 7. E-mail e integrações

`packages/email` é a primeira capacidade do catálogo de integrações (D26). O kernel **não** se prende a um vendor:

| id | Papel | Selecionável quando |
|---|---|---|
| `log` | stdout (dev / opt-in em prod) | sempre |
| `resend` | transporte v1 | `RESEND_API_KEY` no env |
| `smtp` | SMTP genérico (Postmark, Amazon SES, servidor próprio, …) | transporte via `nodemailer`. Env: `SMTP_URL` ou `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS` |

- Credenciais **somente no env do deploy** (D25). `/admin` liga `providerId`s `selectable`; nunca pede nem grava a chave.
- Preferência persistida em `platform_integration_selections` `(capability, provider_id, enabled)`. E-mail é exclusivo; pagamentos acumulam linhas. Sem linha, cai no env (`EMAIL_PROVIDER`, `STRIPE_PIX_ENABLED`) e depois no default.
- `EMAIL_FROM` é identidade do produto, não do vendor. Dev: `onboarding@resend.dev` como Trama.
- Templates React Email: `org-invite`, `password-reset`, `magic-link`, `verify-email`, `receipt`, `support-session`.
- `Idempotency-Key` no send (Trama já testa isso).
- Rate limit persistente, política inicial copiada de `invitationEmailRateLimitPolicy` do Gestor: 100/dia app, 20/dia ator, 3/dia destinatário (fingerprint SHA-256, não e-mail em claro na tabela de limite).
- Métricas do vendor (dashboard Resend, logs SMTP); persistir `providerMessageId` em `emailDeliveries` (sem corpo, `toHash` SHA-256).
- `rateLimitWindows` **somente** convite/e-mail (política Gestor). Auth throttle = tabela Better Auth `rateLimits` (`storage: "database"`), gerada no PR 3 via CLI.

Pagamentos (`packages/billing` catálogo, checkout nos PRs 8–9):

| id | Papel | Seleção | Selecionável quando |
|---|---|---|---|
| `stripe` | cartão / assinatura | múltipla | `STRIPE_SECRET_KEY` |
| `stripe_pix` | PIX one-shot via Stripe | múltipla | chave + `STRIPE_PRICE_GROWTH_PIX` + `STRIPE_PRICE_SCALE_PIX` |
| `abacatepay` | outro PSP | múltipla | registrado; transporte **ainda não**. Env: `ABACATEPAY_API_KEY` |

Cartão e PIX ligados juntos é o caso normal (Contrato B). AbacatePay (ou Mercado Pago, etc.) entra como mais uma linha no mesmo catálogo, não no lugar da Stripe.

Capacidades futuras (storage, LLM) repetem o molde: catálogo no pacote, `single` ou `multiple` no `/admin`, segredo no env.

### 8. UI, tema, i18n

- `packages/ui`: shadcn (new-york), Tailwind v4, tokens CSS.
- Tema único: fundo zinc, acento um `primary` configurável via `--primary` no `:root` (o clone muda 1 arquivo).
- Dark mode: `next-themes`, default `system`, toggle no app shell.
- `next-intl` **não** é obrigatório no v1: copy hardcoded `pt-BR`. Pasta `messages/pt-BR.json` só se o custo for baixo; senão strings nos componentes. Locale default `pt-BR`, moeda `BRL`, datas `pt-BR` / `America/Sao_Paulo`.
- Landing: hero, problema, features (auth/billing/tenancy), pricing 3 colunas, FAQ, CTA. Metadata App Router (`title`, `description`, OG). `sitemap.ts` + `robots.ts`.
- App shell: sidebar (org switcher, notes, settings), header (user, theme), mobile drawer.

Não copiar 40 temas do Arki.

### 9. Hello domain: `notes`

Único domínio de produto no v1. Existe para o agente copiar o padrão.

O router abaixo é o **estado final** após PR 7. O PR 6 entrega o mesmo CRUD **sem** as duas linhas de entitlement (deps só PR 5). O teste de support session entra no PR 12, quando o cookie existe.

```ts
// packages/api/src/routers/notes.ts
const noteInput = z.object({ title: z.string().min(1).max(120), body: z.string().max(8_000) });

export const notesRouter = router({
  list: requirePermission("workspace:view").query(({ ctx }) =>
    db.query.notes.findMany({
      where: eq(notes.organizationId, ctx.scope.organizationId),
      orderBy: desc(notes.createdAt),
      limit: 50,
    }),
  ),
  get: requirePermission("workspace:view")
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const row = await db.query.notes.findFirst({
        where: and(eq(notes.id, input.id), eq(notes.organizationId, ctx.scope.organizationId)),
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      return row;
    }),
  create: requirePermission("notes:create")
    .input(noteInput)
    .mutation(async ({ ctx, input }) => {
      await requireEntitlement(ctx.scope.organizationId, "module.notes"); // PR 7
      await requireWithinLimit(ctx.scope.organizationId, "limit.notes", async () => (await countNotes(ctx.scope)) + 1); // PR 7: nextTotal
      return db.insert(notes).values({
        ...input,
        organizationId: ctx.scope.organizationId,
        createdByUserId: ctx.session.user.id,
      }).returning();
    }),
  update: requirePermission("notes:create")
    .input(noteInput.extend({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => { /* UPDATE ... WHERE id AND organizationId */ }),
  delete: requirePermission("notes:create")
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => { /* DELETE ... WHERE id AND organizationId */ }),
});
```

Testes por PR:

| PR | Asserções |
|---|---|
| 6 | org A não lê/altera nota de org B mesmo com UUID; member sem `notes:create` → FORBIDDEN; `list` um select com `where organizationId`; get/update/delete recusam id cruzado |
| 7 | starter com 20 notes: 21º create falha (`nextTotal=21`); starter com 3 members: 4º convite falha; `module.notes=false` → FORBIDDEN; `effectiveBillingStatus` trial+period null continua trial |
| 12 | support session `read_only` → FORBIDDEN no create; `list` ok; super-admin **sem** membership **abre `/app/notes` no browser** (layout não manda a onboarding) |

### 10. Agent-first

O kit só cumpre a missão se um agente *não* reescrever auth.

`AGENTS.md` (raiz) — copiar o tom de `stripe-kit/AGENTS.md` e `o-trader-ganhador/AGENTS.md`:

- Missão, mapa de pastas, do/don't.
- Como adicionar tabela de domínio (schema → migration → scope obrigatório → router → teste de isolamento → UI em `/app`).
- Como adicionar procedure tenant-scoped (`requirePermission` + sem `organizationId` no input).
- Como adicionar feature cobrada (key no catálogo, valor por plano, `requireEntitlement`, teste de plano starter).
- Comandos: `pnpm check && pnpm test && pnpm --filter @saas/web test:e2e`.
- Segredos: nunca versionar `sk_`, `whsec_`, `NODE_AUTH_TOKEN`, `DATABASE_URL` com senha.

`.cursor/rules/*.mdc`: globs por pacote (`packages/db/**`, `packages/billing/**`). `CLAUDE.md`: aponta para `AGENTS.md` + os 4 fluxos acima. Sem duplicar bíblias.

Seed (`scripts/seed.ts`): org Demo, owner `dev@localhost`, 2 members, 3 notes, plano growth via override (sem Stripe). Super-admin separado.

### 11. Performance

- Pool Postgres via `postgres.js`: `max: 8`, `prepare: false`, processo longo no Railway.
- `prepare: false` atrás de PgBouncer transaction mode.
- Índices: `(organizationId, createdAt desc)` em `notes`; `(organizationId, status)` em billing; unique `(provider, providerEventId)`.
- Better Auth joins (`advanced.database.joins: true`) para `/get-session` e org ativa.
- Listas de tenant: `limit` default 50, cursor, sem `select *` de membros N+1.
- Meta de latência local: procedure `notes.list` p95 < 50 ms com 1k notes na org (não é SLA de produção; é guarda contra N+1).

---

## API / Interface Changes

Não há API prévia neste repo (workspace vazio). Contratos que o v1 congela:

### Better Auth (já versionado pelo vendor)

Rotas em `/api/auth/*`. Cliente `authClient` em `apps/web`.

### tRPC (`packages/api`)

```ts
export const appRouter = router({
  health: publicProcedure.query(() => ({ ok: true as const })),
  entitlements: router({
    me: tenantProcedure.query(({ ctx }) => getOrganizationEntitlements(ctx.scope.organizationId)),
  }),
  notes: notesRouter,
  billing: router({
    checkout: requirePermission("billing:manage").input(z.object({
      planKey: z.enum(["starter", "growth", "scale"]),
      method: z.enum(["card", "pix"]).default("card"),
    }).superRefine((val, ctx) => {
      if (val.method === "pix") {
        if (process.env.STRIPE_PIX_ENABLED !== "true") {
          ctx.addIssue({ code: "custom", message: "PIX desligado neste clone." });
        }
        if (val.planKey === "starter") {
          ctx.addIssue({ code: "custom", message: "PIX só nos planos growth e scale." });
        }
      }
    })).mutation(...),
    portal: requirePermission("billing:manage").mutation(...), // 404/PRECONDITION se !stripeCustomerId
  }),
  platform: router({
    orgs: platformProcedure.query(...),
    startSupportSession: platformProcedure.input(z.object({
      organizationId: z.string().uuid(),
      reason: z.string().trim().min(6).max(500),
    })).mutation(...),
  }),
});
export type AppRouter = typeof appRouter;
```

Webhook Stripe permanece REST. Checkout devolve `{ url }` — o cliente só navega, igual Trader.

### Env (Zod em `packages/env`)

```text
NODE_ENV
APP_ID                          # metadata Stripe
APP_NAME
APP_URL                         # https://...  (também BETTER_AUTH_URL se omitido)
BETTER_AUTH_URL                 # opcional; default APP_URL
BETTER_AUTH_SECRET              # >=32 chars
DATABASE_URL                    # postgres://
GOOGLE_CLIENT_ID                # opcional; os dois ou nenhum
GOOGLE_CLIENT_SECRET
RESEND_API_KEY                  # opcional se o provedor ativo não for resend
EMAIL_FROM
EMAIL_ENABLED                   # default true em prod, false em dev → skip
EMAIL_PROVIDER                  # fallback se /admin não escolheu: log | resend | smtp
SMTP_URL                        # selecionável em /admin quando configurado
SMTP_HOST / SMTP_USER / SMTP_PASS
STRIPE_SECRET_KEY               # opcional no clone sem billing
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_STARTER            # recurring monthly (card)
STRIPE_PRICE_GROWTH             # recurring monthly (card)
STRIPE_PRICE_SCALE              # recurring monthly (card)
STRIPE_PRICE_GROWTH_PIX         # one-time BRL; obrigatório se STRIPE_PIX_ENABLED
STRIPE_PRICE_SCALE_PIX          # one-time BRL; obrigatório se STRIPE_PIX_ENABLED
STRIPE_PIX_ENABLED              # fallback se /admin ainda não escolheu PIX
BILLING_PROVIDER                # fallback legado; o painel pode ligar vários
ABACATEPAY_API_KEY              # catálogo; transporte depois
SENTRY_DSN                      # opcional
POSTHOG_KEY                     # opcional
PLATFORM_ADMIN_EMAIL            # bootstrap
PLATFORM_ADMIN_PASSWORD         # bootstrap (>=10 chars)
NEXT_PUBLIC_APP_URL
```

Zod: Google exige o par; Stripe checkout exige secret+price do plano pedido; ausência de Stripe **não** impede `pnpm dev` (trial local).

---

## Data Model Changes

Schema único Postgres. Tabelas Better Auth geradas pelo CLI (`pnpm dlx auth@latest generate`) e **commitadas** em `packages/db/src/auth-schema.ts`. Tabelas de produto em `packages/db/src/schema.ts`. Uma pasta `packages/db/drizzle/` com SQL versionado (`drizzle-kit generate` / `migrate`). Sem `db:push` em produção.

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ accounts : oauth
  users ||--o{ members : joins
  organizations ||--o{ members : has
  organizations ||--o{ invitations : sends
  organizations ||--|| organizationBilling : bills
  organizations ||--o{ notes : owns
  organizations ||--o{ billingEvents : records
  organizations ||--o{ entitlementOverrides : overrides
  organizations ||--o{ usageCounters : consumes
  organizations ||--o{ supportSessions : supported
  organizations ||--o{ emailDeliveries : sends
  users ||--o{ consents : grants
  users ||--o{ platform_integration_selections : chooses
  planDefinitions ||--o{ planVersions : versions
  planVersions ||--o{ planEntitlements : defines
```

Esboço das tabelas **nossas** (além das do Better Auth: `users`, `sessions`, `accounts`, `verifications`, `organizations`, `members`, `invitations`, `twoFactors`, **`rateLimits`** — gerada pelo CLI, usada em `rateLimit.storage: "database"`):

```ts
export const organizationBilling = pgTable("organizationBilling", {
  organizationId: uuid("organizationId").primaryKey().references(() => organizations.id, { onDelete: "cascade" }),
  status: varchar("status", { enum: ["trial", "active", "past_due", "canceled", "suspended"] }).notNull().default("trial"),
  planKey: varchar("planKey", { length: 32 }).notNull().default("starter"),
  planVersionId: uuid("planVersionId"),
  stripeCustomerId: varchar("stripeCustomerId", { length: 64 }),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 64 }),
  trialEndsAt: timestamp("trialEndsAt"),
  currentPeriodEndsAt: timestamp("currentPeriodEndsAt"),
  timezone: varchar("timezone", { length: 64 }).notNull().default("America/Sao_Paulo"),
  legalName: varchar("legalName", { length: 200 }),   // fatura; NFe fora do v1
  taxId: varchar("taxId", { length: 18 }),            // CNPJ/CPF, só dígitos+máscara
  deletedAt: timestamp("deletedAt"),
}, (t) => [index("org_billing_status_idx").on(t.status, t.planKey)]);

export const notes = pgTable("notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  createdByUserId: uuid("createdByUserId").notNull().references(() => users.id),
  title: varchar("title", { length: 120 }).notNull(),
  body: text("body").notNull().default(""),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("notes_org_created_idx").on(t.organizationId, t.createdAt),
]);

/** Vários provedores por capacidade (pagamentos). Segredos no env (D25/D26). */
export const platformIntegrationSelections = pgTable("platform_integration_selections", {
  capability: varchar("capability", { length: 64 }).notNull(),  // "email" | "payments"
  providerId: varchar("provider_id", { length: 64 }).notNull(), // "resend" | "stripe" | "stripe_pix" | …
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  updatedByUserId: uuid("updated_by_user_id").references(() => users.id, { onDelete: "set null" }),
}, (t) => [primaryKey({ columns: [t.capability, t.providerId] })]);

export const billingEvents = pgTable("billingEvents", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organizationId").references(() => organizations.id), // NULL = não resolvido; exceção à regra 1
  provider: varchar("provider", { length: 32 }).notNull(),
  providerEventId: varchar("providerEventId", { length: 128 }).notNull(),
  type: varchar("type", { length: 80 }).notNull(),
  status: varchar("status", { enum: ["received", "processed", "failed"] }).notNull(),
  payloadHash: varchar("payloadHash", { length: 64 }).notNull(),
  lastError: varchar("lastError", { length: 500 }),
  attemptCount: integer("attemptCount").notNull().default(0),
  receivedAt: timestamp("receivedAt").defaultNow().notNull(),
  processedAt: timestamp("processedAt"),
}, (t) => [
  uniqueIndex("billing_events_provider_event_unique").on(t.provider, t.providerEventId),
  index("billing_events_org_time_idx").on(t.organizationId, t.receivedAt),
  index("billing_events_status_idx").on(t.status, t.receivedAt),
]);

export const planDefinitions = pgTable("planDefinitions", { /* key, name, status — como Lumen */ });
export const planVersions = pgTable("planVersions", { /* version, priceCents, currency=BRL, interval */ });
export const planEntitlements = pgTable("planEntitlements", { /* planVersionId, featureKey, value */ });
export const entitlementOverrides = pgTable("entitlementOverrides", {
  /* organizationId, featureKey, value, reason, grantedByUserId, expiresAt, revokedAt */
});
export const usageCounters = pgTable("usageCounters", {
  /* unique (organizationId, featureKey, periodKey) — periodKey = YYYY-MM no timezone da org */
});
export const supportSessions = pgTable("supportSessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organizationId").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  platformUserId: uuid("platformUserId").notNull().references(() => users.id),
  reason: varchar("reason", { length: 500 }).notNull(),
  mode: varchar("mode", { enum: ["read_only"] }).notNull().default("read_only"),
  expiresAt: timestamp("expiresAt").notNull(),
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export const emailDeliveries = pgTable("emailDeliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organizationId"), // null = e-mail de plataforma (reset, magic)
  template: varchar("template", { length: 40 }).notNull(),
  toHash: varchar("toHash", { length: 64 }).notNull(), // SHA-256 do e-mail
  providerMessageId: varchar("providerMessageId", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export const consents = pgTable("consents", {
  userId: uuid("userId").notNull(),
  kind: varchar("kind", { enum: ["terms", "privacy", "marketing"] }).notNull(),
  grantedAt: timestamp("grantedAt").defaultNow().notNull(),
  ipHash: varchar("ipHash", { length: 64 }),
});
export const auditLogs = pgTable("auditLogs", {
  organizationId: uuid("organizationId"),
  actorUserId: uuid("actorUserId"),
  action: varchar("action", { length: 80 }).notNull(),
  entity: varchar("entity", { length: 80 }).notNull(),
  entityId: varchar("entityId", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [index("audit_org_time_idx").on(t.organizationId, t.createdAt)]);
export const rateLimitWindows = pgTable("rateLimitWindows", {
  scope: varchar("scope", { length: 400 }).notNull(),
  windowStartedAt: timestamp("windowStartedAt").notNull(),
  count: integer("count").notNull().default(0),
}, (t) => [uniqueIndex("rate_limit_scope_window").on(t.scope, t.windowStartedAt)]);
```

**Migração:** repo novo, sem dados. `0000_better_auth.sql` (CLI) + `0001_billing_notes.sql`. Produção: `drizzle-kit migrate` no build (Lumen: `preDeployCommand: ["corepack pnpm db:migrate"]`).

**LGPD / exclusão:** `user` pede delete em `/app/settings/profile`. Job sincrono v1: anonimiza e-mail, revoga sessões, remove memberships; orgs onde é o único owner entram em `deletedAt` + cancelamento Stripe; `auditLogs` permanecem sem PII. Consentimento de termos/privacidade gravado no signup.

Estimativa de storage v1 (ordem de grandeza, 100 orgs × 5 membros × 200 notes): < 100 MB. Irrelevante frente ao Postgres gerenciado.

---

## Alternatives Considered

### 1. Stack: A vs B vs C

| Critério | A Next monolítico | B Vite+Express+tRPC | **C Turborepo + Next (escolhido)** |
|---|---|---|---|
| SEO / landing | Excelente | Fraco (SPA + Express) | Excelente |
| Ecossistema agentes 2026 | Alto | Médio (corpus Manus interno) | Alto |
| Reuso do kernel no 2º SaaS | Copiar pasta | Copiar repo inteiro | Pacotes |
| Familiaridade Pablo/agentes | Nova | Máxima | Média (tRPC + Drizzle permanecem) |
| stripe-kit | Cabe | Cabe (já cabe no Trader) | Cabe, isolado em `packages/billing` |
| Custo v1 | Menor que C | Menor | Aceitável para kit que será clonado N vezes |
| Risco | Kernel mistura com páginas | Repete a dívida Manus (MySQL leftover, wouter, OAuth `_core`) | Aprendizado Next no primeiro clone |

B seria tentador para “entregar esta semana” num produto só. O objetivo é **parar de reconstruir a base**. C paga o pedágio uma vez.

### 2. Auth: Better Auth vs Auth.js vs copiar `localAuth.ts`

| | Better Auth | Auth.js | localAuth Lumen |
|---|---|---|---|
| Orgs, convites, active org | Plugin nativo | Manual | Manual (Gestor ainda no meio da evolução) |
| 2FA TOTP + backup | Plugin | Manual | Ausente |
| Magic link | Plugin | Manual | Ausente |
| OAuth Google | Sim | Sim | Leftover Manus |
| Drizzle adapter | Oficial `@better-auth/drizzle-adapter` | Sim | N/A |
| Superficie a manter | Config + hooks | Muita cola | Já conhecemos, mas é dívida |

Auth.js é o que o marketing do Arki mostra; o próprio demo (lp.usearki.dev) lista Better Auth. Não há motivo para escolher o que exige reimplementar orgs.

### 3. stripe-kit interno vs externo

`stripe-shared-architecture.md` já compara: 2–5 SaaS → pacote privado versionado; muitos módulos que evoluem juntos → workspace. Aqui o kit de *produto* evolui no monorepo; as primitivas Stripe devem continuar publicáveis para Trader/Lumen futuros **sem** puxar Next/tRPC. Por isso **não** absorvemos o código do stripe-kit em `packages/billing`.

### 4. tRPC vs Server Actions vs REST

Server Actions são idiomáticos no App Router, mas testes de isolamento com `createCaller` (padrão Lumen `tenant.test.ts`) são mais simples em tRPC, e os agentes já escrevem routers Zod. REST para webhook é a exceção justificada (raw body).

### 5. MySQL vs Postgres

Lumen/Trama/Trader ainda estão em MySQL por inércia Manus. Better Auth + Drizzle + Postgres no Railway. MySQL não entra no kit.

---

## Security & Privacy Considerations

Ameaça e mitigação (OWASP-minded):

| Risco | Sev. | Mitigação |
|---|---|---|
| IDOR / leitura cruzada de tenant | **P0** | Scope só da sessão; testes e2e + unitários; `organizationId` NOT NULL em tabelas de domínio (exceções: ledger e audit de plataforma) |
| Webhook forjado | **P0** | `verifyWebhookEvent` no raw body; unique `providerEventId` |
| CSRF em cookies de sessão | P1 | Cookie `httpOnly`, `SameSite=Lax`, `secure` em prod; Better Auth CSRF; origin check |
| Credential stuffing | P1 | Rate limit Better Auth + Resend; senha mín. 10 chars (Lumen); 2FA opcional mas exposto em settings |
| Convite enumerável | P1 | `requireEmailVerificationOnInvitation: true`; IDs UUID; rate limit Gestor |
| Impersonation abusiva | P1 | Support session read-only, TTL 30 min, audit log, só `super_admin` |
| Secrets em metadata Stripe | P1 | Envelope do kit; review de `createBillingMetadata` |
| XSS no body de notes | P2 | Render text/markdown sanitizado; CSP default Next |
| PII em logs/Sentry | P2 | Não logar e-mail em claro nos rate limits (hash); `beforeSend` Sentry scrub |
| LGPD: falta base legal / exclusão | P1 | Consent no signup; delete account; privacidade em `/privacy` |
| Token GitHub Packages no git | P1 | `.npmrc` sem `_authToken`; script temporário (Trader) |
| Open redirect OAuth | P2 | `callbackURL` allowlist `APP_URL` |

Headers: fonte única `@saas/security` aplicada em `next.config.ts` e no `proxy.ts` (inclui redirects). CSP com `frame-ancestors 'none'`, `object-src 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, COOP/CORP `same-origin`, HSTS só fora de dev. Sem `SameSite=None`. `poweredByHeader: false`. `APP_URL` HTTP só em localhost. Dev server: `--hostname 127.0.0.1`.

---

## Observability

- **Logs:** JSON em stdout (`level`, `requestId`, `organizationId`, `route`). Sem body de auth, sem raw Stripe.
- **Sentry:** `@sentry/nextjs` se `SENTRY_DSN`; sample traces 10% prod; ignorar `TRPCError` 4xx.
- **PostHog:** se `POSTHOG_KEY`; eventos `org_created`, `checkout_started`, `checkout_completed` (server-side). Sem Himetrica.
- **Métricas mínimas (logs ou Sentry metrics):** `billing.webhook.processed`, `billing.webhook.duplicate`, `auth.failure`, `tenant.forbidden`, latência `notes.list`.
- **Alertas v1 (humano, solo founder):** e-mail Sentry para 5xx; falha de webhook (Sentry issue). Sem PagerDuty.
- **Health:** `GET /api/health` (Lumen/Railway já usam `healthcheckPath`).

---

## Rollout Plan

O “rollout” é a construção do kit e o primeiro clone, não um feature flag em produção existente.

1. **PRs incrementais** (ver seção PR Plan) até `main` verde: typecheck + unit + e2e smoke (auth, isolamento, webhook signature).
2. Preview Vercel por PR; Postgres de preview (Neon branch) ou compose local.
3. Flag `BILLING_PROVIDER` e `STRIPE_*` vazios: app sobe em trial sem chamar Stripe (seed). Checkout retorna erro amigável se priceId ausente — útil para clones ainda sem conta Stripe.
4. Primeiro produto real: clonar repo, grep `APP_ID`, trocar marca, apontar preços.
5. **Copy-on-write:** o kit não tem canal de update automático para clones (não somos o “1 ano de updates” do Arki). Um clone é um repo independente. Se no futuro alguém quiser puxar um pacote (`packages/billing`), faz cherry-pick manual. Não configurar `git remote add kit` como fluxo suportado no v1 — isso mente sobre monorepo de packages. Rollback do kit = reverter PR em `basesaas`.

Feature flags internas v1 (env, não serviço):

- `EMAIL_ENABLED` (false → loga o link no stdout em dev)
- `STRIPE_PIX_ENABLED` (default false)
- `BILLING_PROVIDER`
- `POSTHOG_KEY` / `SENTRY_DSN` (ausente = no-op)

---

## Open Questions

1. ~~Estender stripe-kit 0.2.0 vs adapter local?~~ **Resolvido:** adapter local no v1 (D9/D11). Minor 0.2.0 no kit é melhoria posterior, não bloqueia.
2. ~~Neon vs Supabase vs Railway Postgres?~~ **Resolvido:** Postgres do Railway no mesmo projeto.
3. **next-intl no v1 ou copy colada?** Default: copy colada pt-BR.
4. **Passkeys no v1.1?** Plugin existe; não bloqueia v1.
5. **Nome público do kit** (`basesaas` vs marca). Interno por agora.
6. **Vender o kit um dia?** Fora do v1. Licença atual = `UNLICENSED` em repo privado. Não tratar como MIT público.

## Implementer's appendix

Contratos que um agente inventaria se faltassem. RSC vs client: páginas `/app/notes` são Server Components que chamam `caller.notes.list()` via `createCaller(await createTRPCContext({ headers: await headers() }))`. Mutations no client usam `trpc.notes.create.useMutation` (`@trpc/react-query`).

```ts
// packages/api/src/trpc.ts
export const t = initTRPC.context<typeof createTRPCContext>().create({ transformer: superjson });

// packages/api/src/context.ts — compartilhado com (app)/layout e (onboarding)/layout
export async function resolveAppGate(headers: Headers) {
  const session = await auth.api.getSession({
    headers,
    query: { disableCookieCache: true },
  });
  if (!session) return { kind: "unauthenticated" as const };
  const supportId = parseCookie(headers.get("cookie"), "saas_support_session");
  const supportSession = supportId
    ? await loadActiveSupportSession({ id: supportId, platformUserId: session.user.id })
    : null;
  if (supportSession) return { kind: "support" as const, session, supportSession };
  if (session.session.activeOrganizationId) {
    return { kind: "member" as const, session, supportSession: null };
  }
  return { kind: "needs-onboarding" as const, session };
}

export async function createTRPCContext(opts: { headers: Headers }) {
  const gate = await resolveAppGate(opts.headers);
  if (gate.kind === "unauthenticated") return { session: null, supportSession: null, db };
  return {
    session: gate.session,
    supportSession: gate.kind === "support" ? gate.supportSession : null,
    db,
  };
}
```

```ts
// apps/web/app/(app)/layout.tsx — NÃO envolve /app/onboarding
const gate = await resolveAppGate(await headers());
if (gate.kind === "unauthenticated") redirect("/sign-in");
if (gate.kind === "needs-onboarding") redirect("/app/onboarding");
// support | member → shell

// apps/web/app/(onboarding)/layout.tsx — URL /app/onboarding
const gate = await resolveAppGate(await headers());
if (gate.kind === "unauthenticated") redirect("/sign-in");
if (gate.kind === "member" || gate.kind === "support") redirect("/app");
// needs-onboarding → form criar org
```

```ts
// apps/web/app/api/trpc/[trpc]/route.ts
const handler = fetchRequestHandler({
  endpoint: "/api/trpc",
  router: appRouter,
  createContext: async () => createTRPCContext({ headers: await headers() }),
});

// apps/web — client
httpBatchLink({ url: "/api/trpc", transformer: superjson });
```

SuperJSON **não** vai em `fetchRequestHandler`. Só `initTRPC.create({ transformer })` e `httpBatchLink`.

Webhook de teste: fixture com body + `Stripe-Signature` inválida (espera 400) e `evt_test_` (Trader: `{ verified: true }` sem side effects). E2e de preview **não** aponta para Stripe live.

CNPJ/`legalName` são campos opcionais em `organizationBilling` para a fatura Stripe/Customer; emissão de NFe fica fora do v1.

---

## References

- Arki PT: https://www.usearki.dev/ — EN: https://www.usearki.dev/en
- Better Auth organization plugin: https://better-auth.com/docs/plugins/organization
- Better Auth Drizzle adapter: https://better-auth.com/docs/adapters/drizzle
- Better Auth 2FA / magic link: https://better-auth.com/docs/plugins
- Stripe PIX: https://docs.stripe.com/payments/pix/accept-a-payment (Checkout one-time BRL; sem subscription mode)
- stripe-kit `0.1.1`: https://github.com/souopablosilva/stripe-kit (`AGENTS.md`, `src/index.ts`)
- o-trader-ganhador: `AGENTS.md`, `stripe-shared-architecture.md`
- gestor-de-lives: `MULTI_TENANT_SAAS_PLAN.md`, `docs/architecture-multitenancy-performance-review.md` (P1 de pool já corrigido em código), `server/db/connection.ts` (`max: 3/8`), `server/domains/shared/tenant-scope.ts`, `server/tenantIsolationGuards.test.ts` (existe; lê `audience/repository.ts` e `landing-pages/repository.ts` exigindo `scope.organizationId`), `server/invitationEmailRateLimit.ts`
- lumen-barbearia-saas: `server/localAuth.ts`, `server/tenant.ts`, `server/entitlements.ts`, `docs/backend-first.md`, `scripts/bootstrap-super-admin.mjs`, `drizzle/schema.ts` `supportAccessSessions`, `railway.json`
- trama-editorial: Resend + convites + `template.json` `web-db-user`
- Stripe Utils (Ruby, `/Users/pablosilva/Programming/Stripe Utils`): scripts operacionais; **não** entram no kit
- Arki (site, não repo local): matriz de features é intenção de cobertura, não test plan — revalidar na implementação
- PIX invite-only: docs Stripe, não a conta Stripe do Pablo

---

## PR Plan

Cada PR é mergeável sozinho com CI verde. Grafo:

```text
1 → 2 → 3 → 4 → 5 → 6 notes CRUD → 7 entitlements → 8 stripe ledger → 9 PIX local
                  └→ 10 email (deps: 4)
11 ← 4 + 6 + 7 + 8
12 ← 5 + 6 + 11     (support cookie + layout resolveAppGate)
13 ← 4 + 8
14 ← 11
15 ← 6 + 8 + 11 + 12
16 ← 11 + 12 + 13 + 15
17 ← 16
```

### PR 1 — Skeleton do monorepo

- **Título:** `chore: scaffold turborepo, pnpm workspaces e apps/web vazio`
- **Arquivos:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `packages/config/*`, `packages/env/*` mínimo, `apps/web` (página `ok`, `proxy.ts` cookie-only), `.gitignore`, `.nvmrc` (22), `LICENSE` (`UNLICENSED`), `README.md` mínimo, `.github/workflows/ci.yml` (typecheck)
- **Deps:** nenhuma
- **Descrição:** Next.js **16**, TypeScript strict, `pnpm check`. Sem auth.

### PR 2 — Postgres local + Drizzle

- **Título:** `feat(db): postgres 17, drizzle kit e docker-compose`
- **Arquivos:** `docker-compose.yml`, `packages/db/**` (client + pool 3/8), `.env.example` (`DATABASE_URL`)
- **Deps:** PR 1
- **Descrição:** `postgres:17`; `drizzle-kit generate/migrate`; `prepare: false`.

### PR 3 — Better Auth (e-mail/senha, sessão, 2FA, magic link, Google opcional)

- **Título:** `feat(auth): better auth com drizzle adapter e páginas de login`
- **Arquivos:** `packages/auth/**`, auth-schema + migration, `apps/web/app/api/auth/[...all]/route.ts`, páginas `(auth)`, helper `sendEmail` **stdout** (sem pacote `email` ainda)
- **Deps:** PR 2
- **Descrição:** Cookie httpOnly SameSite=Lax; reset 30 min; Google só se o par de env existir; `trustedOrigins`; `BETTER_AUTH_URL`. Sem orgs.

### PR 4 — Organizações, convites, switch, papéis

- **Título:** `feat(orgs): plugin organization, convites e org ativa na sessão`
- **Arquivos:** plugin org + `permissions.ts`, página criar org, settings/members, testes de convite (envio ainda stdout)
- **Deps:** PR 3
- **Descrição:** owner/admin/member; `setActive` único caminho de switch. A rota `/app/onboarding` no grupo `(onboarding)` entra no PR 11 (layouts).

### PR 5 — tRPC + isolamento de tenant

- **Título:** `feat(api): tRPC tenantProcedure, platformProcedure e createTRPCContext`
- **Arquivos:** `packages/api/**` (context com `disableCookieCache`), `apps/web/app/api/trpc/[trpc]/route.ts`, SuperJSON, `scope.ts`
- **Deps:** PR 4
- **Descrição:** `organizationId` só da sessão. `platformProcedure` definido. Support cookie ainda não existe (branch `ctx.supportSession` sempre null).

### PR 6 — Domínio sample `notes` (CRUD, sem billing)

- **Título:** `feat(notes): CRUD tenant-scoped como padrão copiável`
- **Arquivos:** schema `notes`, router list/get/create/update/delete **sem** `requireEntitlement`, páginas `/app/notes`, testes de isolamento e RBAC
- **Deps:** PR 5 **somente**
- **Descrição:** Hello domain mergeável. **Não** chama entitlements. **Não** testa support session.

### PR 7 — Entitlements genéricos

- **Título:** `feat(billing): catálogo de planos, resolvedor, trial request-time e quotas`
- **Arquivos:** `packages/billing/entitlements.ts`, `plan*`, `entitlementOverrides`, `usageCounters`, `ensureEntitlementCatalog`, `requireEntitlement` / `requireWithinLimit`, trial matrix, wrap de `notes.create`
- **Deps:** PR 6
- **Descrição:** Sem Stripe. `requireWithinLimit(..., () => count + 1)`. Hooks de convite com `nextTotal`. Testes: 21ª note / 4º convite no starter; trial com period null continua trial. Sem add-ons.

### PR 8 — stripe-kit + Customer estável + ledger duas fases + portal

- **Título:** `feat(billing): customer reutilizável, checkout, portal e webhook two-phase`
- **Arquivos:** adapter local, `ensureStripeCustomer`, webhook route, `.npmrc` registry, `scripts/install-private-packages.sh`, testes assinatura inválida / crash-after-received / replay processed / **duas corrotinas no mesmo `evt_`**
- **Deps:** PR 7
- **Descrição:** kit `0.1.1` para metadata/verify/portal. Ledger com `SELECT … FOR UPDATE`. Checkout **não** usa `createCheckoutSession` do kit. Portal recusa sem `stripeCustomerId`.

### PR 9 — PIX via adapter local + interface de provider

- **Título:** `feat(billing): PIX one-shot flagado e PaymentProvider`
- **Arquivos:** ramo PIX no adapter local, `STRIPE_PIX_ENABLED`, copy `/pricing`, stub AbacatePay, testes de contrato
- **Deps:** PR 8 **somente** (não espera stripe-kit 0.2.0)
- **Descrição:** Contrato B. Prices one-time `STRIPE_PRICE_GROWTH_PIX` / `SCALE_PIX` (não reusar recurring). Zod recusa `method=pix` + starter ou flag off. CTA `/pricing` só com flag.

### PR 10 — E-mail React Email + rate limit persistente

- **Título:** `feat(email): packages/email, templates Resend e rateLimitWindows`
- **Arquivos:** `packages/email/**`, `emailDeliveries`, `rateLimitWindows` (**só** convite/e-mail)
- **Deps:** PR 4
- **Descrição:** PR 3 **não** cria este pacote (só stdout). Auth throttle já usa `rateLimit.storage: "database"` + tabela `rateLimits` gerada no PR 3. Templates: convite, reset, magic, verify, receipt. Catálogo D26: e-mail `single` (`log` / `resend` / `smtp`); pagamentos `multiple` (`stripe` / `stripe_pix` / `abacatepay`).

### PR 11 — Marketing, app shell, settings, dark mode

- **Título:** `feat(web): landing, pricing, shell, settings e tema`
- **Arquivos:** `(marketing)/*`, `apps/web/app/(app)/layout.tsx`, `apps/web/app/(app)/app/{page,notes,...}/page.tsx`, `apps/web/app/(onboarding)/layout.tsx`, `apps/web/app/(onboarding)/app/onboarding/page.tsx`, `packages/ui`, `next-themes`, settings
- **Deps:** PRs **4, 6, 7, 8**
- **Descrição:** `(app)` redireciona `needs-onboarding` para `/app/onboarding` no grupo **irmão**. Sem loop. Support cookie (null até PR 12) já é ramo do helper.

### PR 12 — Super-admin + support session read-only

- **Título:** `feat(platform): lista de orgs e acompanhamento somente leitura`
- **Arquivos:** `scripts/bootstrap-super-admin.ts`, `(platform)/*`, `supportSessions`, cookie, testes tRPC **e** request de `(app)/layout`
- **Deps:** PR 5 (rebase em 6 e 11 para notes + layout)
- **Descrição:** Super-admin **não** chama `setActive`. Asserção: GET `/app/notes` com cookie de support e **sem** `activeOrganizationId` devolve 200 (não 302 `/app/onboarding`). tRPC list ok; create FORBIDDEN.

### PR 13 — LGPD, exclusão de conta, consentimento

- **Título:** `feat(privacy): consentimento, exclusão de conta e cancelamento Stripe`
- **Arquivos:** `consents`, fluxo delete, `/privacy` `/terms`, `docs/lgpd.md`
- **Deps:** PR 4, PR 8
- **Descrição:** signup grava termos/privacidade; delete anonimiza.

### PR 14 — Sentry, PostHog opcional, health

- **Título:** `chore(obs): sentry, posthog no-op e /api/health`
- **Arquivos:** Sentry, health route
- **Deps:** PR 11 (rotas reais). Healthcheck mínimo pode ter vindo no PR 1; este PR fecha DSN/scrub.
- **Descrição:** no-op sem env.

### PR 15 — Playwright smoke + CI completo

- **Título:** `test(e2e): auth, isolamento de notes, support read-only e webhook signature`
- **Arquivos:** `apps/web/e2e/*`, `playwright.config.ts`, CI compose; Stripe CLI ou fixture
- **Deps:** PRs 6, 8, 11, **12**
- **Descrição:** cinco jornadas: (1) signup **sem org** → um 302 e `/app/onboarding` HTTP 200; (2) auth; (3) isolamento notes; (4) support read-only; (5) webhook signature.

### PR 16 — AGENTS.md, regras Cursor/Claude, docs de deploy

- **Título:** `docs: AGENTS.md, cursor rules e deploy Vercel/Railway`
- **Arquivos:** `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/*`, `docs/*` (inclui platform + LGPD)
- **Deps:** PRs 11, 12, 13, 15
- **Descrição:** mapa, do/don't, copy-on-write, PIX invite-only, Vercel primário.

### PR 17 — Seed + polish do clone

- **Título:** `chore: seed demo e README de clone`
- **Arquivos:** `scripts/seed.ts`, README “como criar um produto em 15 min”
- **Deps:** PR 16
- **Descrição:** `pnpm dev` com org Demo, sem Stripe.

---

*Fim do draft. Próximo passo de implementação: PR 1 no workspace `/Users/pablosilva/Programming/repos/basesaas`.*
