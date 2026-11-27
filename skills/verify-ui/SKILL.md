---
name: verify-ui
description: Verifica no browser uma mudança visível do BaseSaaS. Use depois de alterar tela, rota, estilo ou dado renderizado.
---

# Verificar a interface

Um screenshot não fecha a tarefa.

1. Abra o fluxo e faça o que a pessoa faria: clicar, digitar, enviar, navegar.
2. Passe nas rotas que leem o mesmo estado.
3. Inclua vazio, erro e o caso que a mudança pode quebrar.
4. Se o layout mudou, olhe desktop e uma largura de celular.
5. Achou defeito: corrija e percorra de novo.

Sem browser, use o teste ou um curl no dev server e diga o que ficou sem ver.
