---
name: deploy
description: Publica um clone BaseSaaS com domínio próprio. Use ao configurar Railway, DNS, APP_URL ou o health check.
---

# Colocar no ar

Siga `docs/deploy-railway.md`. O código não importa SDK de host.

- Um clone, um projeto, um env. `DATABASE_URL`, `APP_URL` https, `BETTER_AUTH_SECRET` com 32 caracteres ou mais.
- Domínio: CNAME no DNS, `APP_URL` e `BETTER_AUTH_URL` iguais ao https público, redirect do Google em `/api/auth/callback/google`.
- `EMAIL_FROM` num domínio verificado no Resend ou no SMTP.
- Saúde: `GET /api/health`. Migração roda no pre-deploy.

Não grave chave no painel. Não use http fora de localhost.
