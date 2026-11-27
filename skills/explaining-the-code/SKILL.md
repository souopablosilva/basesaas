---
name: explaining-the-code
description: Explica por que o BaseSaaS autoriza no layout e no tRPC, e não no proxy. Use quando perguntarem o porquê de uma decisão do kernel, ou ao comando explaining-the-code.
---

# Explicar o código

Responda a partir do código e do `AGENTS.md`. Não invente uma regra que não está lá.

- O `proxy.ts` só sabe se existe cookie. Ele não abre o banco. Organização, papel e support session mudam sem o proxy perceber, então a checagem fica no layout e no `tenantProcedure`, com `disableCookieCache`. Um cache de cinco minutos deixaria membership revogada ainda válida.
- O cookie de support guarda o id da linha `support_sessions`, não o id da organização. Quem acompanha não chama `organization.setActive`, porque o plugin recusa quem não é membro. Write nesse modo devolve `FORBIDDEN`.
- O sujeito de cobrança é a organização (`metadata.billing_subject_id`). O webhook, não a página de sucesso do Checkout, muda o plano.
- Notas existem para serem copiadas. Não são o produto.

Se a pergunta for "por que não no middleware", a resposta é a primeira: o proxy não é o lugar da autorização.
