# LGPD no kernel

O clone já nasce com o mínimo para conta e workspace. A política pública em `/privacy` e `/terms` é texto de partida — cada produto substitui pelo jurídico próprio.

## O que o kit grava

| Dado | Onde | Base típica |
|---|---|---|
| Nome, e-mail, senha (hash) | `users` / `accounts` | Execução de contrato |
| Sessão | cookie httpOnly `SameSite=Lax` | Legítimo interesse / contrato |
| Consentimento termos, privacidade, marketing | `consents` (IP só em hash) | Consentimento no cadastro |
| Dados do workspace | tabelas com `organization_id` | Contrato com a organização |

Logs de e-mail guardam hash do destinatário, não o endereço em claro. Observabilidade (Sentry/PostHog) é no-op sem env e não deve receber PII.

## Cadastro

O checkbox de termos/privacidade é obrigatório. `privacy.recordSignup` grava `terms` e `privacy`; marketing é opcional. Sem o aceite, a UI não envia o sign-up.

## Exclusão de conta

Em `/app/settings/profile`:

1. Recusa se o usuário ainda é `owner` de alguma organização (transfira ou exclua o workspace antes).
2. Revoga sessões e 2FA.
3. Remove memberships restantes.
4. Anonimiza nome/e-mail, marca `banned` e apaga a imagem.

A linha em `users` permanece porque notas e FKs de domínio apontam para o autor. Workspaces de outros membros **não** são apagados. Cancelamento Stripe fica na org (owner) em `/app/settings/billing`, não neste fluxo.

## Cookies

- Sessão Better Auth: httpOnly, Lax, Secure em produção. Valor opaco.
- Support: `saas_support_session`, httpOnly, Lax, Max-Age 1800. Valor = UUID da linha, **nunca** o org id.
- Proxy só vê presença de cookie. Autorização é no layout / tRPC com `disableCookieCache`.

## Agentes

Não logar e-mail em claro. Não aceitar `organizationId` do cliente como autorização. Não gravar segredo em `consents` ou no painel.
