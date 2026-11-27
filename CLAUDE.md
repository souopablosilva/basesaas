# Claude

Leia `AGENTS.md` antes de editar. Este repositório é o kernel clonável (BaseSaaS), não um produto de domínio.

- Stack: Next.js 16 App Router (`apps/web/proxy.ts`), Turborepo, pnpm, Postgres 17 + Drizzle, Better Auth, tRPC 11.
- Domínio novo copia `notes` (tabela com `organizationId` NOT NULL, `tenantProcedure` / `tenantWriteProcedure`, quota no servidor).
- Autorização nunca no `proxy.ts`. Webhook Stripe é raw body em `POST /api/stripe/webhook`, não tRPC.
- Manus é legado: não reintroduzir `template.json`, `server/_core`, `vite-plugin-manus-runtime`.
- stripe-kit não é dependência. Billing vive em `packages/billing`.
- `pnpm check` e `pnpm test` precisam passar. UI: verificar no browser quando o fluxo for visível.

Skills de procedimento: `skills/`. O índice está em `AGENTS.md`.

Docs: `docs/deploy-railway.md`, `docs/lgpd.md`, `docs/platform.md`, `DESIGN.md`.
