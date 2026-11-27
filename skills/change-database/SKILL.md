---
name: change-database
description: Altera o schema Postgres do BaseSaaS com Drizzle sem reescrever migração já aplicada. Use ao criar tabela, coluna ou índice.
---

# Mexer no banco

1. Edite o schema em `packages/db/src`. Postgres only. IDs `uuid`.
2. `pnpm db:generate`. Leia o SQL gerado antes de aplicar.
3. Não edite uma migração que já rodou em algum ambiente. Crie outra.
4. `pnpm db:migrate` no banco local (porta 5433).
5. Dado de tenant leva `organizationId` NOT NULL e índice composto.

Pool permanece `max: 8`, `prepare: false`.
