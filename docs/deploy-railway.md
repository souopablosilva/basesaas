# Deploy no Railway

O kernel não importa Railway. Precisa de processo Node, `PORT`, `DATABASE_URL` e `GET /api/health`. Este guia é o caminho oficial; outro host com o mesmo contrato também serve.

Segredos só no env do serviço (D25).

## Serviços

1. Crie um projeto Railway por SaaS (um clone = um projeto).
2. Adicione **PostgreSQL** no mesmo projeto e injete `DATABASE_URL` no serviço web.
3. Conecte o repo. O `railway.json` na raiz define build, migrate e start.

## Env obrigatório

| Variável | Notas |
|---|---|
| `DATABASE_URL` | Plugin Postgres do Railway |
| `APP_URL` | `https://…` do domínio público (não HTTP) |
| `APP_ID` / `APP_NAME` | Identidade do clone |
| `BETTER_AUTH_SECRET` | ≥ 32 caracteres, único por SaaS |
| `RESEND_API_KEY` | Conta Resend deste SaaS, se o provedor ativo for Resend |
| `EMAIL_FROM` | Domínio verificado; teste: `onboarding@resend.dev` |

Opcionais: `EMAIL_PROVIDER` (`log` / `resend` / `smtp`), `SMTP_*` (catálogo; transporte depois), `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (os dois ou nenhum), `STRIPE_*`, `ABACATEPAY_API_KEY`, `SENTRY_DSN`.

O super-admin liga as integrações em `/platform` entre as que já têm env. Pagamentos: vários ao mesmo tempo. A chave nunca entra no painel.

## Comportamento

- `preDeployCommand` roda `pnpm db:migrate` antes de trocar o container.
- Health check: `GET /api/health`.
- Processo long-running: pool Postgres `max: 8`, `prepare: false`.
- `next start` escuta `0.0.0.0` e a `PORT` que o Railway injeta.

## Região

Preferir `sa-east-1` / São Paulo quando o Railway oferecer, para latência e LGPD.
