---
name: create-feature
description: Cria uma feature de domínio no BaseSaaS copiando notes. Use ao adicionar tabela, procedure tRPC ou tela de produto.
---

# Criar feature

Copie `notes`. Não crie `server/` na raiz.

1. Tabela em `packages/db` com `organizationId` NOT NULL e índice composto. Gere uma migração nova (`skills/change-database`).
2. Router em `packages/api`: list/get com `tenantProcedure`; create/update/delete com `tenantWriteProcedure`. Se for cobrado, `requireEntitlement` / `requireWithinLimit` no servidor.
3. A UI não envia `organizationId`. O escopo sai da sessão.
4. Teste de isolamento: dois contextos não leem o dado um do outro.

Apague o sample quando o domínio real existir. Regras completas: `AGENTS.md`.
