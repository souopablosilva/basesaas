# Plataforma (`/platform`)

Área do **super-admin** do clone (`users.role = "super_admin"`). Não exige membership de organização. Não chamar `organization.setActive` neste fluxo.

## Bootstrap

```bash
PLATFORM_ADMIN_EMAIL=voce@exemplo.com PLATFORM_ADMIN_PASSWORD='senhasegura10' pnpm bootstrap:admin
```

Opcional: `--name=Pablo`. O script cria o usuário se não existir e promove o e-mail. Segredo só no env.

## Integrações

`/platform` liga provedores **já configurados no env**. E-mail é um transporte (`log` / Resend / SMTP). Pagamentos aceitam vários ao mesmo tempo (Stripe cartão + PIX + stub AbacatePay). Chaves nunca entram no painel (D25).

## Acompanhamento (support session)

1. Em `/platform/orgs`, informe um motivo (≥ 6 caracteres) e clique em Acompanhar.
2. O servidor grava `support_sessions` (`mode = read_only`, TTL 30 min) e seta o cookie `saas_support_session` com o **UUID da linha**.
3. `tenantProcedure` usa `supportSessions.organizationId` como tenant key. Super-admin sem membership entra em `/app/notes`.
4. Writes (`tenantWriteProcedure`) devolvem `FORBIDDEN` (“O acompanhamento permite apenas consulta.”).
5. Encerrar revoga a linha e apaga o cookie.

Se o super-admin também tiver `activeOrganizationId` de um workspace do qual é membro, o valor tem que coincidir com a org acompanhada.

Não usar o impersonation mutável do plugin `admin` para cliente.
