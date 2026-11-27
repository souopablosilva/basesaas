---
name: fix-bug
description: Corrige um bug no BaseSaaS reproduzindo antes e parando quando a mesma tentativa falha de novo. Use ao depurar erro, teste vermelho ou comportamento errado.
---

# Corrigir bug

1. Reproduza e anote o comando ou o clique que falha.
2. Uma hipótese por vez. Leia o código no caminho do erro antes de editar.
3. Se o mesmo comando falhar com a mesma saída, pare e mude a hipótese. Não rode de novo esperando outro resultado.
4. Corrija a causa. Não esconda com comentário ou `expect` mais frouxo.
5. Rode o teste mais estreito que cobre o caso. Diga o que não rodou.
