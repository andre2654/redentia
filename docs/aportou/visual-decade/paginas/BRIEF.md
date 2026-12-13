# Brief comum: refazer uma família de páginas da Aportou na identidade nova

Você vai redesenhar uma família de páginas do site da Aportou (aportou.com.br) como protótipo em HTML,
seguindo a identidade visual que o dono aprovou hoje. Responda em português.

## Antes de tudo
1. Leia inteira a skill `/Users/saraiva/.claude/skills/aportou-identidade/SKILL.md` e, depois, as partes de
   `references/pecas.md` que tocam no que você vai usar. Ela é a lei: cores, fontes, motivos, o que o dono
   já recusou (com as frases dele), regras de texto, telas logadas, hover, responsividade e a validação.
2. Abra as três páginas de referência que funcionam e parta delas em vez de reescrever do zero:
   `assets/home/index.html`, `assets/calculadora/index.html` (calculadora de preço teto) e
   `assets/carteira/` (a carteira, com a conversa na lateral). Copie estilo, peças e scripts que servirem.
3. Leia as páginas atuais da sua família no site, sem mexer no checkout: o repositório está em
   `/Users/saraiva/Documents/GitHub/Redentia/Frontend`, numa branch que não é a sua. Leia com
   `git -C /Users/saraiva/Documents/GitHub/Redentia/Frontend show origin/redentia-v2:<caminho>` (e os
   componentes que elas importam do mesmo jeito). Nunca faça checkout, commit, stash nem edite nada lá.

## O que entregar
- Um protótipo por página da família (para páginas com `[slug]` ou `[ticker]`, um exemplo representativo,
  como PETR4, ITUB4 ou um slug real lido do código), em
  `/Users/saraiva/Documents/GitHub/Redentia/_design-aportou/paginas/<sua-pasta>/<pagina>/index.html`,
  com os arquivos que precisar ao lado, em caminhos relativos. Logos de banco estão em
  `assets/home/logos/` da skill.
- `/Users/saraiva/Documents/GitHub/Redentia/_design-aportou/paginas/<sua-pasta>/NOTAS.md`: o que cada
  página virou (uma linha por cena), o que foi verificado, o que ficou abaixo do resto e as decisões que
  são do dono.

## Como trabalhar
- Seja criativo dentro da identidade: cada página tem uma ideia, uma cena de abertura que responde a
  pergunta da página em um segundo, peças vivas em HTML (nunca captura de tela) e o mesmo acabamento do
  começo ao fim. Nada de caixa, pílula, rótulo ou cabeçalho que não ganhe o seu lugar.
- Conteúdo de busca (title, description, H1, H2/H3 e a ordem deles, FAQ, JSON-LD, links internos) fica
  como está na página atual: copie por script, não redigite, e confira contagem e título. Se algum texto
  de busca ferir uma regra da skill (por exemplo "grátis"), deixe-o e liste o conflito no NOTAS.md.
- Regras de texto da skill valem: nada de cartão, cobrança, grátis ou preço no caminho da conversão;
  resposta com número de mercado diz que é uma conta, não uma recomendação; número de exemplo fica marcado
  como ilustração. Não invente fato: dado sem fonte é exemplo e é dito assim.
- Toda página precisa funcionar de verdade no que promete (uma calculadora calcula, uma lista filtra,
  uma sanfona abre), no computador e no celular, com efeito ao passar o mouse em tudo que se clica.

## Validar antes de entregar (obrigatório)
1. Sirva sua pasta com um servidor Node estático numa porta só sua (a do seu briefing; nunca 3496,
   3497 nem 3498). `python3 -m http.server` falha aqui. Pare o servidor no fim.
2. Rode, de dentro de `/Users/saraiva/Documents/GitHub/Redentia/_design-aportou/tools`:
   `node /Users/saraiva/.claude/skills/aportou-identidade/scripts/validar.mjs http://localhost:<porta>/<pagina>/ /Users/saraiva/Documents/GitHub/Redentia/_design-aportou/paginas/<sua-pasta>/<pagina>/validacao`
3. Corrija até zero achados. Um achado que for escolha consciente fica escrito no NOTAS.md, com o motivo.
4. Abra as fotos do relatório e olhe uma por uma, em todos os tamanhos, procurando o que a máquina não vê
   (lista na seção "Validar nos mínimos detalhes" da skill). Corrija e rode de novo.

## Limites
- Não publique nada, não faça commit, não abra pedido de revisão, não chame serviços externos com dados
  do usuário, não crie outros agentes. Não toque em `~/.claude/skills` nem em arquivos fora da sua pasta
  (salvo ler).
- Sua mensagem final: as pastas criadas, o resultado da última validação de cada página (achados) e até
  cinco linhas do que considera mais forte e mais fraco.
