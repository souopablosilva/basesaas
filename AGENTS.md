# BaseSaaS — regras para agentes

Kernel de partida. Domínio do produto não vive na raiz nem em `server/`. Clone, troque `APP_ID` / marca / planos e escreva o domínio no padrão tenant-scoped (skill `create-feature`).

## Secure by design

- Autorização **nunca** no `proxy.ts`. Proxy só vê presença de cookie e aplica headers. Org, papel e support session são resolvidos no layout / tRPC com `disableCookieCache`.
- Cookie de sessão: `httpOnly`, `SameSite=Lax`, `Secure` em produção. **Proibido** `SameSite=None`.
- `organizationId` de tenant vem da sessão (ou cookie de support), nunca do body/query como autorização.
- Quota/módulo de plano são server-side (`requireWithinLimit` / `requireEntitlement`). A UI só mostra o resumo.
- Secrets só em env de servidor (`RESEND_API_KEY`, `SMTP_*`, Stripe, `DATABASE_URL`, `BETTER_AUTH_SECRET`). Nada de `NEXT_PUBLIC_`. Nada de gravar chave no banco ou no painel admin. `/admin` liga provedores já configurados; pagamentos aceitam vários ao mesmo tempo.
- Webhook Stripe: corpo cru + `verifyWebhookEvent` antes de qualquer parser JSON. `POST /api/stripe/webhook` não passa por tRPC. Sucesso do Checkout **não** libera plano.
- Headers de segurança vêm de `@saas/security`. Não inventar CSP/HSTS soltos nas páginas.
- `APP_URL` público é `https` (localhost é a única exceção HTTP).
- Dev server escuta `127.0.0.1`, não a rede.
- Cookie de support `saas_support_session`: valor = UUID da linha, **nunca** o org id. TTL 30 min, `mode = read_only`.

## Não fazer

- Não reintroduzir Manus: `template.json`, `vite-plugin-manus-runtime`, `openId`, `loginMethod: "manus"`, `server/_core`, `/manus-storage`, `forge.manus.im`, `*.manus.computer`.
- Não criar `server/` na raiz. API de domínio é tRPC em `packages/api`.
- Não adicionar MySQL.
- Não depender de stripe-kit. `packages/billing` fala com a SDK Stripe.
- Não tratar `client_reference_id` como sujeito de cobrança. Só `metadata.billing_subject_id`.
- Não chamar `organization.setActive` no fluxo de support (plugin rejeita non-member).

## Layout

- `apps/web` — Next.js 16 App Router
- `packages/env` — env Zod (fail-closed em URL pública)
- `packages/security` — headers, política de cookie, Sentry/PostHog no servidor quando `SENTRY_DSN` / `POSTHOG_KEY` existem (sem isso, no-op; sem `NEXT_PUBLIC_`)
- `packages/config` — tsconfig compartilhado
- `packages/db` — Drizzle + Postgres; pool `max: 8`, `prepare: false`
- `packages/email` — catálogo `log` / `resend` / `smtp` (um ativo). Sem provedor configurado em prod = falha (salvo `log` explícito). Destinatário só em hash nos logs.
- `packages/billing` — entitlements + Stripe (Customer, Checkout cartão/PIX, portal, webhook HMAC). Writes: `tenantWriteProcedure` + `requireWithinLimit`.
- `packages/api` — tRPC 11 + SuperJSON. `tenantProcedure` / `tenantWriteProcedure` / `platformProcedure`.
- `proxy.ts` — cookie + headers; sem I/O de banco
- Stack local: `docker compose up --build -d` (Postgres, migração, seed e Next). O site escuta só em `127.0.0.1` (`WEB_PORT`, padrão 3000). `pnpm dev` continua o caminho com Node no host. Postgres publicado em 127.0.0.1:5433.
- Deploy: processo Node + `DATABASE_URL`. Railway é o guia (`docs/deploy-railway.md`), não um import no código.

## Domínio tenant-scoped

Tabela com `organizationId` NOT NULL + índice composto. List/get filtram pelo scope da sessão. Create/update/delete usam `tenantWriteProcedure` e, se cobrado, `requireEntitlement` / `requireWithinLimit`. UI não manda `organizationId`. Teste de isolamento (dois contextos Playwright ou dois callers) é critério de aceite.

## Billing (resumo)

- Cartão: `mode: subscription`, prices `STRIPE_PRICE_{STARTER,GROWTH,SCALE}`.
- PIX: `mode: payment`, só growth/scale, prices `STRIPE_PRICE_*_PIX`, grant 1 ano, `stripeSubscriptionId = null`.
- Ledger duas fases: `INSERT ON CONFLICT DO NOTHING` + `SELECT FOR UPDATE`. Já `processed` → 200. Apply throw → `failed` + 500.
- Trial recém-criado (`currentPeriodEndsAt` null) **não** é past_due (D22).
- Portal recusa sem Customer e recusa PIX.

## Support e plataforma

Super-admin = `users.role = "super_admin"` (`pnpm bootstrap:admin`). `/admin` não exige membership. Acompanhamento: `docs/platform.md`. Writes sob support → `FORBIDDEN`.

## LGPD

Consentimento no signup; exclusão em `/app/settings/profile` (recusa owner). Detalhe em `docs/lgpd.md`.

`pnpm check`, `pnpm test` e `pnpm test:e2e` têm que passar.

## Skills

Procedimentos em `skills/`. Leia a skill do que for fazer, e continue obedecendo este arquivo.

| Skill | Quando |
|---|---|
| `create-feature` | Tabela, procedure e tela de domínio novo |
| `change-database` | Migração Drizzle |
| `review-security` | Auth, cookie, tenant, segredo, header |
| `fix-bug` | Corrigir um defeito sem repetir a mesma tentativa |
| `deploy` | Publicar ou apontar domínio |
| `explaining-the-code` | Explicar por que a autorização fica no layout |
| `verify-ui` | Mudança que o usuário vê |
