---
name: aportou-identidade
description: Use para criar, revisar ou simplificar a experiência e a identidade visual da Aportou B2C na web, de uma interação ao site inteiro. Inclui Início, Carteira, ferramentas, conteúdo, cadastro, conversa, marketing e protótipos. Também se aplica a pedidos como “enxugar”, “mais intuitivo”, “mais polido” ou “com a cara da Aportou”. Exclui Redentia Business e apps nativos.
---

# Identidade da Aportou

Quem está começando a investir deve conseguir explicar, com as próprias palavras, o que aconteceu com o dinheiro e o que pode fazer a seguir. A qualidade do desenho aparece na facilidade dessa explicação.

No produto web, leia [Revisão B2C](references/revisao-b2c.md) e observe a tela em uso antes de editar. Para construir uma peça de protótipo, consulte a parte relevante do [guia técnico](references/pecas.md).

## Como decidir

Trabalhe uma seção por vez, olhando também o que vem antes e depois. Use estas perguntas para orientar o desenho, sem criar um relatório a cada mudança.

**O que a pessoa veio descobrir?** Formule a pergunta na linguagem dela. Observe o que ela já sabe ao chegar, o que precisa comparar e o que faria com a resposta. Escolha o que merece o primeiro olhar. Se a tela já resolve bem a tarefa, preserve-a.

**O que ela precisa ver junto?** Aproxime a resposta da referência que lhe dá sentido. Período, unidade ou uma ressalva podem mudar a conclusão. A primeira leitura precisa funcionar só com a rolagem.

**Onde está o esforço?** Procure repetições, contas mentais, escolhas prematuras e caminhos difíceis de descobrir. Considere cortar uma repetição, juntar dados relacionados, trocar uma explicação por uma marca visual ou levar uma ação até o objeto. Compare as alternativas pela clareza, precisão e quantidade de decisões exigidas.

**O que se perde com o corte?** Se a pessoa passa a adivinhar, decorar um número, abrir várias janelas ou perguntar ao chat para entender o básico, reveja a solução. Às vezes uma palavra a mais resolve melhor que um novo componente.

## O site inteiro na identidade

A referência editorial é a Decade. Aportou tem papel claro, tinta quase preta, títulos leves em Newsreader, interface em Figtree e números tabulares. Crie hierarquia com escala, alinhamento, proximidade e espaço. Use a cor para guiar o olhar e dar sentido aos dados. Escreva em português simples e preciso.

No Nuxt, procure o componente mais próximo e os tokens em `app/assets/css/tokens.css`. Leve o mesmo cuidado de tipografia, contraste, ritmo e movimento até o último detalhe aberto. O que parece interativo precisa responder, e o que é interativo precisa ser reconhecível antes do gesto.

### Aberturas

Busque uma ideia que nasça do assunto da página. Uma distribuição pede proporções. Uma evolução pede tempo. Uma comparação pode ficar melhor em duas linhas alinhadas. A bandeira, as faixas, a luz e o céu sobre a água dão personalidade onde ajudam a contar essa história. Reserve espaço para o dado respirar. Uma tela de consulta pode ser marcante só pela tipografia.

O movimento ajuda a perceber o que mudou. Durante gestos rápidos, mantenha o valor legível e ligado à seleção atual. A informação precisa sobreviver à ausência de animação, imagem ou mouse.

### Telas logadas

No Início, a pergunta é “O que mudou?”. Na Carteira, “Onde está meu dinheiro e como evoluiu?”. Use “Onde está meu dinheiro?” e “Quanto ganhei ou perdi?” como referências aprovadas. Preserve esses blocos e os estilos que os afetam, salvo pedido específico. A conversa acompanha a tarefa e ajuda a aprofundá-la.

## Validar nos mínimos detalhes

Compare o antes e o depois com os mesmos dados. Percorra a tarefa no desktop e no celular. Observe a primeira leitura, investigue um detalhe e volte. Escolha também um caso que possa contrariar o desenho, como uma perda, um histórico curto ou uma conexão indisponível. Corrija o que atrapalhar a compreensão ou o uso. Distinga o que conseguiu verificar de uma hipótese.

Ao aprender com o feedback, atualize o princípio correspondente. Guarde o motivo e um exemplo útil. Remova orientações superadas e deixe detalhes de implementação nas referências. Uma solução local só merece virar orientação geral se ajudar a decidir outro caso.

Preserve dados, cálculos, privacidade, acessibilidade, conteúdo de busca e condições comerciais. Só abra um pedido de revisão de código, publique ou altere produção se houver pedido explícito.
