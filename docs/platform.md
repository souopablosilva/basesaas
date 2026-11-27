# Plataforma (`/admin`)

Área do **super-admin** do clone (`users.role = "super_admin"`). Não exige membership de organização. Não chamar `organization.setActive` neste fluxo.

## Bootstrap

```bash
PLATFORM_ADMIN_EMAIL=voce@exemplo.com PLATFORM_ADMIN_PASSWORD='senhasegura10' pnpm bootstrap:admin
```

Opcional: `--name=Pablo`. O script cria o usuário se não existir e promove o e-mail. Segredo só no env.

## Visão, clientes e configurações

`/admin` mostra os clientes e o estado da cobrança (teste, ativo, em atraso). Não mostra valor pago, id do Stripe nem documento fiscal. A equipe de cada cliente fica na tela Equipe, dentro do workspace. O painel não lista membros.

`/admin/plans` edita nome exibido, preço mensal, limites (equipe, e-mails) e visibilidade dos três planos. A página pública `/pricing` é gerada do banco (`plan_definitions` + `plan_versions` + `plan_entitlements`). O valor **cobrado** vem do Price na Stripe (`STRIPE_PRICE_*` no env) — o painel só controla o valor exibido e os limites. Esconder um plano tira ele do `/pricing`, mas quem já assinou continua no plano.

`/admin/orgs` lista os clientes. **Ver** abre `/admin/orgs/[id]` com slug, plano, cobrança, fim do teste, fim do período, fuso, nome legal e data de criação. `/admin/accounts` redireciona para essa lista.

`/admin/settings` guarda o que não é segredo: cadastro aberto ou fechado, e e-mail de suporte no rodapé público. A identidade (`APP_NAME`, `APP_ID`, `APP_URL`) é só leitura. Fechar o cadastro vale para e-mail, link e Google; quem já tem conta continua entrando.

## Integrações

`/admin/settings` também liga provedores **já configurados no env**. E-mail é um transporte (`log` / Resend / SMTP). Pagamentos aceitam vários ao mesmo tempo (Stripe cartão + PIX + stub AbacatePay). Chaves nunca entram no painel (D25).

## Acompanhamento (support session)

1. Em `/admin/orgs` (menu **Clientes**), informe um motivo (≥ 6 caracteres) e clique em Acompanhar.
2. O servidor grava `support_sessions` (`mode = read_only`, TTL 30 min) e seta o cookie `saas_support_session` com o **UUID da linha**.
3. `tenantProcedure` usa `supportSessions.organizationId` como tenant key. Super-admin sem membership entra em `/app`.
4. Writes (`tenantWriteProcedure`) devolvem `FORBIDDEN` (“O acompanhamento permite apenas consulta.”).
5. Encerrar revoga a linha e apaga o cookie.

Se o super-admin também tiver `activeOrganizationId` de um workspace do qual é membro, o valor tem que coincidir com a org acompanhada.

Não usar o impersonation mutável do plugin `admin` para cliente.
