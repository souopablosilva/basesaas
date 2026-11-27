---
name: review-security
description: Revisa autorização, cookie, tenant e segredo no BaseSaaS. Use antes de fechar mudança em auth, proxy, billing, support ou headers.
---

# Revisar segurança

Confira contra `AGENTS.md`:

- `proxy.ts` só vê cookie e aplica headers. Org, papel e support session ficam no layout e no tRPC, com `disableCookieCache`.
- `organizationId` de autorização vem da sessão ou do cookie de support, nunca do body ou da query.
- Cookie de sessão: httpOnly, SameSite=Lax, Secure em produção. Support: valor é o UUID da linha, TTL 30 min, read-only.
- Segredo só em env de servidor. Sem `NEXT_PUBLIC_` para chave. Sem chave no banco ou no painel.
- Webhook Stripe continua corpo cru e assinatura antes do JSON. Não tratar sucesso de Checkout como plano ativo.

Se a mudança vaza dado entre organizações, pare e corrija antes de seguir.
