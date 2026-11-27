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

Opcionais: `EMAIL_PROVIDER` (`log` / `resend` / `smtp`), `SMTP_URL` ou `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS`, `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (os dois ou nenhum), `STRIPE_*`, `ABACATEPAY_API_KEY`, `SENTRY_DSN`, `POSTHOG_KEY`, `POSTHOG_HOST`.

O super-admin liga as integrações em `/admin` entre as que já têm env. Pagamentos: vários ao mesmo tempo. A chave nunca entra no painel.

## Comportamento

- `preDeployCommand` roda `pnpm db:migrate` antes de trocar o container.
- Health check: `GET /api/health`.
- Processo long-running: pool Postgres `max: 8`, `prepare: false`.
- `next start` escuta `0.0.0.0` e a `PORT` que o Railway injeta.

## Domínio próprio

1. No serviço web, abra **Settings → Networking → Custom Domain** e informe o host, por exemplo `app.seudominio.com`.
2. No DNS, crie o registro que o Railway mostrar (em geral um `CNAME` para o host do serviço). Espere o certificado ficar ativo.
3. Ajuste o env e faça um novo deploy:
   - `APP_URL=https://app.seudominio.com` (https, sem barra no final)
   - `BETTER_AUTH_URL` igual ao `APP_URL`, se você definir os dois
4. No Google Cloud, se o login social estiver ligado, o redirect autorizado é `https://app.seudominio.com/api/auth/callback/google`.
5. No Resend ou no SMTP, o `EMAIL_FROM` usa um domínio que você já verificou nesse provedor. O domínio do app e o domínio do e-mail não precisam ser o mesmo.
6. Confira `GET https://app.seudominio.com/api/health` antes de mandar alguém criar conta.

`localhost` é a única URL pública em http. Qualquer outro host sem https falha no env.

## Região

Preferir `sa-east-1` / São Paulo quando o Railway oferecer, para latência e LGPD.
