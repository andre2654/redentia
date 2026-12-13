---
name: aportou-identidade
description: A identidade visual da Aportou (papel claro, tinta quase preta, serifa leve, amanhecer sobre a água, a bandeirinha do logo, celulares de conversa, cenas dirigidas pela rolagem), com a página de referência pronta para copiar. Use sempre que for criar, refazer, estender ou revisar qualquer página, seção, landing, tela de marketing, e-mail visual, protótipo ou peça da Aportou (aportou.com.br), e também quando o pedido for "no estilo da home nova", "com a cara da Aportou", "igual à home", "use a identidade", "deixe mais polido", "mais limpo", "com menos informação" ou "mais uau" em algo da Aportou, mesmo que a pessoa não fale em identidade. Cobre também as calculadoras e as telas logadas (a carteira, com a conversa na lateral). Não é para o produto B2B (Redentia Business) nem para os apps de iPhone, Mac e Watch.
---

# Identidade da Aportou

A cara da Aportou que o dono aprovou depois de recusar três outras. Nasceu numa home refeita "no
espírito da Decade" (decade.com), afinada seção por seção com ele, e depois foi levada a uma
calculadora e à tela de carteira. Este arquivo diz o que a identidade é e por que cada escolha
existe. Há três páginas inteiras, funcionando, para partir delas:

| Página | Arquivo | Quando partir dela |
|---|---|---|
| Home | `assets/home/index.html` | landing, página da marca, qualquer peça nova |
| Calculadora de preço teto | `assets/calculadora/index.html` | calculadoras, guias, páginas longas de busca |
| Carteira | `assets/carteira/index.html` | telas logadas, painéis, conversa na lateral |

`references/pecas.md` diz onde está cada peça dentro delas e como funciona.

**Copie da página de referência em vez de reescrever.** O céu, a bandeira de faixas, o celular de
conversa e a cena dos 2.000 levaram muitas rodadas para ficar certos; reescrever de memória devolve
os defeitos que já foram resolvidos. Para ver uma página rodando: `node servir.mjs 3498` de dentro
da pasta dela (servidor em Python falha quando lançado pelo aplicativo). A carteira é montada por
`python3 montar.py` a partir de `carteira.html`, `carteira.css` e `carteira.js`, reaproveitando o
estilo, o céu, a bandeira e a conversa da home: edite essas três fontes, não o `index.html`.

## O que a pessoa tem de sentir

Tranquilidade e clareza, com momentos de espanto. Quem abre a página precisa sentir que a Aportou é
incrível e, ao mesmo tempo, que ali o dinheiro dela está sob controle. Disso saem as três regras
que decidem quase tudo:

1. **Pouca informação.** A queixa que deu origem a esta identidade foi "falta polimento e tem MUITA
   informação". Uma ideia por tela, uma frase curta, uma peça viva. Na dúvida, tire.
2. **A calma é o padrão; o espanto é raro e merecido.** Papel claro, muito vazio, tipografia leve.
   O efeito forte (o céu, a explosão dos 2.000) aparece em poucos pontos e por isso funciona.
3. **A cor mora na atmosfera, não na interface.** A interface é papel e tinta. O azul e o quente
   vêm do céu ao amanhecer e do ponto azul da marca.

## A base

Tudo fica sob a classe raiz `.ad`, com prefixo `ad-` em cada classe, para nada colidir com o site.

| | |
|---|---|
| Papel (fundo) | `#f7f5f1` |
| Painel (fundo das peças) | `#efece6` |
| Tinta (texto, botão) | `#0e0d0b` |
| Cinza (texto de apoio) | `#6e6c69` · claro `#a39f98` |
| Fio (divisórias) | `rgba(14,13,11,.1)` |
| Azul da marca | `#2563eb` (degradê do ladrilho: `#4a82f8` → `#1d4ed8`) |
| Noite (seções escuras) | `#0c0b0a` |
| Quente do sol | `#ffd2a8` (a bandeira do logo no fecho), `#f3c39a` no céu |
| Verde do WhatsApp | `#1faa59`, só em botão e ícone do WhatsApp |

- **Títulos:** Newsreader, peso 300, espaçamento `-0.02em`, entrelinha `1.02`, sem ponto final.
  Grandes de verdade: `clamp(38px, 5vw, 76px)` no herói, `clamp(28px, 3vw, 44px)` nas seções.
- **Texto e interface:** Figtree 400/500. Números sempre tabulares.
- **Rótulos miúdos:** JetBrains Mono 11px, caixa alta, espaçamento `.08em`. Só para legendas como
  "ILUSTRAÇÃO, CARTEIRA DE EXEMPLO"; nunca para frases.
- **Botões:** 40px de altura, cantos de 6px (quase retos), preto cheio ou branco. Nada de pílula.
- **Cantos:** 14px nos quadros grandes, 8px nos painéis, 38px no celular.
- **Menu:** uma pílula pequena, branca, flutuando no centro do topo, com o logo real.
- **Vidro:** só sobre o céu (cartão pequeno do herói, cartões do "Comece").

## Os motivos da marca

São cinco, e a página se reconhece por eles. Reuse; não invente outro sem motivo.

- **O amanhecer sobre a água parada.** Um céu desenhado na placa de vídeo, com um parâmetro que vai
  do amanhecer (abertura) ao entardecer (fecho). O fecho responde à abertura: "Durma sabendo como a
  sua carteira está". Sempre dentro de uma moldura de cantos redondos, com grão por cima.
- **A bandeirinha do logo.** É o único símbolo. O dono pediu "a bandeirinha, só que mais moderna" e
  recusou as versões em ladrilho de vidro e em cartão branco. As formas aprovadas: sozinha, grande,
  com um degradê que corre como um rio; em faixas verticais que tremulam atrás dos painéis claros;
  pequena e branca num ladrilho azul, como avatar da Aportou nas conversas; e dentro do logo
  grandão que fecha a página. O caminho da bandeira está em `references/pecas.md`.
- **O ponto de luz.** Os 2.000 cenários nascem de um ponto; a luz explode, os caminhos se abrem.
- **Os bancos em órbita.** Logos reais dos bancos, em cinza (`grayscale(1)`), pequenos, girando em
  duas elipses finas. Logo colorido quebra a sobriedade; ele pediu "mais no estilo do site".

- **A serra.** O céu sozinho é da marca; quando a página fala de uma coisa específica, a paisagem
  passa a ser essa coisa. Na calculadora, o preço da ação é uma serra no horizonte, na frente do
  sol, e o teto é um fio de luz. Na carteira, a serra é o caminho do patrimônio em doze meses. Em
  miniatura (a serrinha), ela acompanha cada linha de uma lista de ativos. É o que liga o topo ao
  resto da página.

## As peças

Cada uma está pronta na página de referência. Detalhes, medidas e pegadinhas em
`references/pecas.md`.

| Peça | Para quê |
|---|---|
| Abertura com o céu | primeira dobra da home, das páginas da marca e das calculadoras; título no centro, sem emblema em cima |
| Frase que acende | uma frase no escuro que se ilumina palavra por palavra com a rolagem |
| Tela cheia com painel | uma linha de texto em cima (título, apoio, botão) e um painel grande com uma peça viva |
| Celular de conversa | mostrar o aviso e a pergunta como conversa que acontece: digita, pensa, responde |
| Bandeira de faixas | o fundo dos painéis claros; tremula, presa no mastro |
| Cena dos 2.000 | o momento de espanto: explosão de luz, leque de caminhos, número gigante, íris |
| Rolagem em passos | um gesto leva à próxima tela cheia |
| Cartões de vidro, lista de fios, sanfona | "Comece", calculadoras e perguntas |
| Fecho | o céu ao entardecer, um pedido só e o logo grande no pé; sem rodapé |

Página longa de busca (calculadora, guia)? Leia antes a seção "Páginas longas de busca".

## Como montar algo novo

1. **Ache a peça mais próxima** na página de referência e parta dela. Seção nova copia a vizinha:
   mesmas margens, mesmo título, mesmo painel.
2. **Escreva a ideia da tela numa linha** antes do código. Se a tela precisa de duas ideias, são
   duas telas.
3. **Peça viva, nunca captura de tela.** Cartão, conversa ou gráfico em HTML, com dado de exemplo
   coerente entre as peças (a mesma carteira, os mesmos bancos) e a legenda em mono dizendo que é
   ilustração.
4. **Alterne claro e escuro** para dar ritmo: céu, noite, papel, papel, noite, papel, céu.
5. **Olhe antes de mostrar.** Abra no navegador, no computador e no celular, e confira o console.
   Todo defeito sério desta página só apareceu olhando.

## Páginas longas de busca (calculadoras, guias)

Algumas páginas vivem do Google: a do preço teto traz a maior parte dos cliques do site e carrega
vinte títulos, dezesseis perguntas e listas de ações. Ali "pouca informação" não pode virar "cortar
texto". A saída é separar a página em duas partes com papéis diferentes.

**O que não se toca.** `title`, descrição, endereço, H1, o texto e a ordem dos H2 e H3, os
parágrafos, as perguntas e respostas, os dados estruturados (JSON-LD) e os links internos. Copie
por script do arquivo atual, não redigite, e confira a contagem de títulos contra a página de
origem. Confira o `title` a olho também: num teste, o script pegou o primeiro `title:` do arquivo
(o nome de um método) e a página saiu com o título errado sem ninguém notar. Isso vale mesmo quando o texto fere outra regra daqui (por exemplo "grátis" num título de
busca): mude botões e chamadas, deixe o texto de busca como está e liste o conflito para o dono
decidir. Na página do preço teto as contas e os rótulos também são dele.

**A parte de cima é a ferramenta, no céu, com a mesma paz da home.** Foram três tentativas até
acertar, e vale conhecer as duas que erraram:

1. Céu com o título, uma legenda, o número, a linha de apoio, uma régua Hoje/Teto e um painel
   grande de vidro com pergunta, botões e campos. Ele disse que não gostava do horizonte ali.
2. Papel claro em torno da empresa (nome, ladrilho com a sigla, gráfico de preço, selo, abas,
   campos e quatro cartões de método). "Ficou feio, muita informação."
3. A aprovada como direção: "pode ser mais igual antes, mas passando a sensação da landing, de paz
   e ao mesmo tempo de simplicidade". Ou seja, o problema da primeira não era o céu, era o excesso.

O que a primeira tela leva, e só isso:

- o céu ao amanhecer na moldura de cantos redondos, com o sol livre no meio da tela;
- **a paisagem é a ação:** ele pediu que o fundo da calculadora tivesse "mais a ver com a ação que
  o cara está vendo". O preço da ação vira uma serra no horizonte, na frente do sol (contorno
  branco fino, corpo em sombra azul que se desfaz na água), o teto é um fio de luz pontilhado
  atravessando a tela, e duas etiquetas pequenas marcam "Hoje" e "Teto". Trocar de ação troca a
  serra. Deixe espaço à direita para as etiquetas (a serra vai até uns 80% da largura; 58% no
  celular) e desfaça a sombra antes do ponto de hoje, para não acabar num corte reto;
- o título da página (o H1, que é texto de busca) no centro, em serifa, pequeno e meio apagado;
- o resultado em número gigante, branco: `clamp(96px, 14vw, 220px)`;
- uma linha de apoio (preço de hoje e margem);
- embaixo, uma pílula de vidro escuro, no centro, só com a pergunta e a escolha da ação ("Até
  quanto vale pagar por [ITUB4]"). Nenhum campo para preencher: ele viu os cinco campos na faixa e
  pediu "só selecionar a ação, sem colocar mais nenhum dado". Os números próprios ficam para quem
  quiser, fechados em "Usar os meus números", no cartão da tela seguinte.

Nada de régua, legenda acima do número, selo, parágrafo explicando, abas ou atalhos nessa tela. Os
métodos descem para a tela seguinte, num cartão branco sobre a bandeira de faixas, cada um só com
nome, valor, barra e margem. Texto obrigatório que não cabe na dobra continua no HTML, mais abaixo
ou só para leitor de tela (a trilha, por exemplo).

Cuidados que custaram uma rodada: o vidro tem de ser escuro (`rgba(14,24,72,.46)` para baixo),
porque vidro claro sobre a parte clara do céu deixa os campos ilegíveis, sobretudo no celular; e
nada de texto ou campo em cima do sol.

**A parte de baixo é uma biblioteca, não uma pilha de seções.** A primeira tentativa empilhou vinte
blocos de texto com o mesmo peso e a página voltou a parecer cheia. Para a leitura ficar calma:

- **Uma coluna de leitura** de até uns 68 caracteres, com os títulos na serifa leve. Nada de duas
  ou três colunas de texto lado a lado.
- **Um índice logo no começo da biblioteca**, em lista de fios, com âncoras para os blocos.
- **Agrupe os títulos em três ou quatro capítulos** (por exemplo: usar, entender, comparar, tirar
  dúvidas), cada um com bastante respiro antes. O capítulo é só espaço e um rótulo em mono; não
  crie H2 novo nem mude a ordem dos que existem.
- **Texto longo fechado em sanfona** (`<details>`): o conteúdo continua no HTML, o Google lê, e a
  pessoa vê uma lista de títulos em vez de um muro. Deixe aberto só o primeiro de cada capítulo.
- **Listas grandes** (48 ações, rankings) viram linhas de fio com "ver todas", mostrando umas oito.
- **Uma peça viva por capítulo, no máximo**, ligada à conta de cima (a fórmula com os números que a
  pessoa digitou, por exemplo). O resto é texto.
- **Alterne o fundo só entre capítulos** (papel e painel), não a cada seção.
- **O motivo da abertura reaparece na biblioteca.** Na página do preço teto, cada linha da lista
  de ações ganhou a sua serrinha (o mesmo contorno da abertura, em miniatura), e a conta viva de
  "Como calcular" ficou presa ao lado do texto enquanto ele rola. São essas voltas do motivo que
  fazem a página parecer uma obra só; sem elas a biblioteca vira um documento.
- **Convite no meio da página: uma ideia e um botão.** Título, um parágrafo curto e o pedido. A
  lista de três vantagens embaixo do parágrafo repetia o que ele já dizia e saiu.

O fecho continua sendo o céu ao entardecer com um pedido só.

## Telas logadas (a carteira)

A tela de quem já entrou segue a mesma identidade, mas a conta muda: ali a pessoa quer ver e
perguntar, não ser convencida. A primeira versão, só com telas calmas empilhadas, voltou com
"precisa ter o chat sempre na sidebar, se não fica pouca informação". O que ficou:

- **Abertura em papel com o patrimônio gigante em tinta,** uma linha (ganho do dia e de doze
  meses) e os bancos como rios. A primeira versão abria no céu com a serra do ano; ele disse "aqui
  acho que não precisa ser esse horizonte". O que entrou: cada banco é um rio da largura do que tem
  lá, com o nome e o valor na nascente; os quatro descem, se juntam embaixo do total e seguem
  juntos, subindo de leve. Por dentro corre a cor da bandeira-rio. É a promessa da Aportou
  desenhada (o dinheiro espalhado vira uma carteira), e passar o mouse num rio ou num banco o
  acende e recua os outros. O céu ficou para a home, as calculadoras e os fechos. A primeira
  versão dos rios era pequena, embaixo do total; ele pediu "algo mais impactante, que preencha
  toda a hero". Os rios agora nascem na borda esquerda de cima a baixo, ocupam uns 60% da altura
  onde se juntam, passam atrás do total (com um véu de papel atrás do número para ele ler) e
  balançam devagar. Os nomes dos bancos ficam em pílulas de vidro escuro na nascente. Depois ele
  pediu o fundo "com a mesma cor do chat, esse preto azul-escuro": o topo da carteira é a mesma
  noite da conversa (degradê azul do canto para o quase preto, com grão), com o total em branco e
  um véu escuro atrás dele. Assim o topo e a lateral formam um só ambiente. Por fim ele pediu "mais
  moderno, mais como a Decade faria: modernidade, simplicidade e robustez". Os rios deixaram de
  ser faixas de cor e viraram feixes de fios brancos finos, um fio a cada R$ 1.500, que se juntam
  num cabo só depois do total; um pulso de luz percorre os fios. Os nomes dos bancos ficaram em
  mono pequeno, sem pílula. A lição: cor e degradê chamam atenção, mas o que passa robustez é
  a linha fina, a contagem e a luz, sem enfeite. Na rodada seguinte ele pediu o topo "assim também, com barras
  mais grossas e que se movam, mais parecido com o do chat": o topo ganhou a mesma bandeira de
  faixas da conversa, em barras grossas (`data-escala="2.6"` no canvas multiplica o passo e a
  largura das barras), tremulando, sobre a mesma noite. Os fios e os nomes dos bancos saíram.
  Assim topo e conversa usam o mesmo desenho. Logo em seguida veio a correção que vale
  para qualquer topo de tela logada: "assim eu não consigo saber quanto tenho, nem minhas contas,
  nem o gráfico". Desenho bonito sem o dado não serve. O que ficou: as barras grossas da conversa
  viraram o gráfico do patrimônio em 12 meses (cada barra um ponto, crescendo do pé ao abrir,
  ondulando de leve, a luz azul passando, a última em branco é hoje, e o mouse mostra o valor da
  semana); embaixo do total, a frase de calma; no pé do topo, as quatro contas numa régua com logo,
  nome, valor e um traço com a parte de cada uma. Regra: o topo de uma tela logada mostra o total,
  o gráfico e as contas; o efeito é a forma desses dados, não um enfeite no lugar deles. A régua das contas
  termina num lugar para conectar mais um banco (um "+" tracejado que vira botão ao passar o mouse),
  e a conversa na lateral vai de ponta a ponta: colada no topo, no pé e na borda direita, sem cantos
  redondos nem respiro ("deixe o chat ocupando tudo"). Depois ele pediu para tirar da conversa o cartão "A conversa está
  vendo"; a indicação de contexto ficou só na bandeira-rio ao lado do título da seção, na frase do
  campo ("Pergunte sobre os seus ativos") e nas perguntas sugeridas, que mudam com a tela.
- **Seções em papel, uma ideia cada:** onde está o dinheiro (mapa das classes e bancos em cinza),
  os ativos (lista de fios com a serrinha), os proventos (o ano em doze barras, a de dezembro
  vazada porque ainda vai cair), a correlação (meia matriz de pontos, com a frase do par em serifa
  ao lado) e o futuro (o leque dos 2.000 no escuro).
- **A conversa fica sempre à mão, e faz parte da página.** Foram quatro rodadas:
  1. Caixa branca fixa na lateral. "Precisa ser mais uau, tipo a Decade, e mais integrado."
  2. Quadro de noite, irmão do quadro do céu (mesmos cantos, mesma altura, bandeira de faixas em
     branco ao fundo). A fala da Aportou é texto solto, com a abertura em serifa grande; só a
     pergunta da pessoa vira balão. Sugestões são linhas com seta, não etiquetas. Aprovado.
  3. A conversa já seguia a rolagem, mas de forma discreta. "Isso precisa ficar mais claro."
     Entrou um cartão "A conversa está vendo: Os seus ativos", que pisca quando muda. Na página,
     a primeira marca foi uma etiqueta preta "NA CONVERSA" com um ponto pulsando, ao lado do
     título: "isso está feio". Depois veio a bandeirinha num ladrilho azul antes do título; ele pediu "sem essa
     box, aquela bandeirinha que muda de cor, tipo a da landing". A que ficou é a bandeira-rio
     (`.ad-rio`): a bandeirinha sozinha, sem ladrilho, com o degradê correndo por dentro, do
     tamanho de uma letra, entrando à esquerda do título da seção em foco e saindo das outras. O
     cartão da conversa usa a mesma bandeira, e é a repetição do símbolo que liga as duas pontas.
  4. "Tem cenários dele ficando muito espremido." A lateral só existe a partir de 1100 px; abaixo
     disso vira uma doca no pé da tela, que abre a conversa por cima. A doca é irmã do menu de
     cima: pílula branca e pequena, com a bandeirinha, a frase "Pergunte sobre…" (que muda com a
     tela) e o botão preto de enviar. A primeira doca, um bloco azul-escuro com rótulo em mono e
     um botão branco "Perguntar", voltou com "achei feio isso". Em tela baixa a lateral
     encolhe a abertura e mostra duas sugestões.
- **O que a torna integrada, e ele gostou ("o scroll até a parte ficou massa"):**
  - as perguntas sugeridas mudam conforme a seção que está no meio da tela;
  - a resposta rola a página até o trecho de que fala e o acende, e traz "Ver na carteira";
  - clicar num ativo faz dele o assunto: o cartão passa a "A conversa está falando de Vale", as
    perguntas viram sobre ele e há um "Voltar à tela".

Numa tela logada, a densidade vem da conversa e das peças vivas, não de mais texto. Se a tela
parecer vazia, a saída é dar à pessoa algo para perguntar e ver responder, não empilhar cartões.

## O passar do mouse

O dono pediu que "tudo tenha algum efeito" ao passar o mouse, usando a identidade. Três ideias
guiam, e todo efeito novo deve sair de uma delas:

- **A luz.** Sobre um gráfico, o mouse vira um fio de luz: na serra do topo, um fio desce do céu até
  o ponto, com o valor e o mês ("mai · há 7 meses"); no leque do futuro, um fio vertical marca o
  ano e mostra os três valores daquele ponto (os rótulos grandes recuam para não brigar). Nos
  botões, um brilho azul e quente segue o mouse por dentro.
- **A bandeira-rio.** O degradê azul→sol aparece onde algo é apontado: o fio que se desenha sob os
  links do menu, a barra de proventos apontada, a borda das sugestões da conversa.
- **O recuo.** O que não está sendo olhado se apaga um pouco, para o apontado ganhar foco: as
  outras linhas de ativos, as outras fatias do mapa, as outras barras, os outros bancos. Na
  matriz de correlação, o ponto acende a sua linha, a sua coluna e os dois nomes.

Mais: a linha de ativo recebe um véu da cor do amanhecer e a serrinha se redesenha; o logo do
banco apontado ganha cor; o rótulo de cenário apontado acende a sua linha no leque; a seta das
sugestões corre e fica quente; o WhatsApp fica verde. Tudo fica dentro de `@media (hover: hover)
and (pointer: fine)`, para não grudar no toque do celular, e respeita o movimento reduzido.

Para testar, o painel do aplicativo não entrega bem o mouse emulado: dispare `PointerEvent` pelo
script, ou confira com o mouse de verdade.

## Validar nos mínimos detalhes

O dono olha com lupa: um número que parte em duas linhas, um rótulo cinza que mal se lê, um botão
sem efeito ao passar o mouse, uma etiqueta que sobra. Antes de mostrar qualquer tela, valide em três
camadas, nesta ordem.

**1. A máquina mede.** Rode o validador:

```
node scripts/validar.mjs <url> <pasta>
```

Ele precisa de `playwright-core`: rode de uma pasta que o tenha (no Mac do dono, `_design-aportou/tools`
do repositório Redentia) ou aponte `PLAYWRIGHT_DE=/pasta`. Abre a página em seis tamanhos (celular em
pé e deitado, tablet, notebook baixo, computador, tela grande), desce a página toda e confere: erro de
console e arquivo que não carregou; rolagem lateral; texto sobre texto; texto cortado; número em
reais ou porcentagem partido em duas linhas; letra abaixo de 10 px; fonte fora das três da
identidade; contraste abaixo de 4,5:1 sobre fundo liso; alvo de toque menor que 40 px no celular;
palavra de pagamento (cartão, cobrança, grátis); imagem quebrada; e, no computador, cada botão e
link que não muda nada ao passar o mouse. Fotografa a primeira dobra e cada seção em cada tamanho,
mais a página com movimento reduzido, e escreve `relatorio.html` com os achados e as fotos.
A meta é zero achados. Um achado que for escolha (um nome de ativo longo que vira reticências de
propósito) fica escrito no relato, com o motivo.

**2. Você olha as fotos, uma por uma.** O validador não vê o que é de gosto. Abra as fotos de
cada tamanho e confira:

- O topo responde a pergunta da tela em um segundo (na carteira: quanto tenho, onde, como andou).
- Nada em cima do sol, do número grande ou do gráfico; nada encostado no menu ou na doca.
- Uma ideia por tela; nenhuma caixa, pílula, rótulo ou cabeçalho que não ganhe o seu lugar (ele já
  mandou tirar etiqueta, cartão de contexto, ladrilho, cabeçalho com nome, linha de rodapé).
- Os motivos aparecem e se repetem (bandeirinha, faixas, serra, luz), sem um sexto inventado.
- O que se mexe começa na hora; nada pisca sem motivo.
- O mesmo assunto tem a mesma forma em todas as telas (a conversa, os números, os rótulos).

**3. Você usa a página.** Com o navegador: passe o mouse em tudo, clique nos botões, troque de
ativo, abra a conversa, role devagar até o fim, redimensione. Procure estados presos (um realce que
não apaga), animação que espera o painel estar visível, e o que só aparece em uma largura.

Pegadinhas que as três camadas já pegaram e que voltam:

- O zerador `.ad p, .ad ul { margin: 0 }` vence regras de uma classe só: margem que "não pega" pede
  `.ad .coisa`.
- Animação de entrada com `opacity: 0` até a animação rodar some na foto e no painel em segundo
  plano; o essencial (nomes, números) aparece sem depender de animação.
- Desenho em canvas que avança por `requestAnimationFrame` encadeado para quando a aba não está à
  vista; avance pelo relógio (`performance.now()`) num laço com `setTimeout`.
- Um brilho absoluto dentro de um botão com `overflow: hidden` aumenta o `scrollWidth`: meça o
  texto com um `Range`, não o elemento.
- Emulação de tamanho no painel do aplicativo engana observadores de rolagem e o mouse; confirme no
  validador, que roda sem janela.

## O site inteiro na identidade (12/12)

Em 11–12/12 todas as famílias de páginas do site foram refeitas como protótipo, cada uma por um
agente que leu esta skill: home, calculadoras de renda fixa e de ações, páginas de ativo, rankings e
listas, conteúdo editorial, funil e conta, conversa e avisos, institucional. Estão em
`_design-aportou/paginas/<família>/<página>/` do repositório Redentia, com `NOTAS.md` por família
(decisões que são do dono) e um índice em `_design-aportou/paginas/index.html`. Antes de refazer uma
página, abra a da mesma família lá: ela já passou pelo validador.

O que funcionou em todas e vale repetir:

- **A paisagem é o assunto da página.** Na calculadora, a conta (o saldo contra o que saiu do bolso,
  os degraus do IR); no ativo, o preço; nos proventos, uma luz que cai da serra na água para cada
  pagamento; no ranking, a lista inteira vira a serra e o primeiro fica no cume; no guia, os cinco
  tetos são fios de luz; na simulação, a própria pergunta é a tela.
- **A escolha da pílula muda a página inteira de uma vez:** a serra, o número gigante e a lista.
- **Texto de busca copiado do HTML que o servidor entrega** (aportou.com.br, sem JavaScript, um
  pedido por vez com intervalo), conferido a cada montagem por script: title, description, canônico,
  JSON-LD byte a byte, títulos na ordem e links internos.
- **Montar a página a partir de fontes** (molde e dados) com um script, em vez de editar o HTML
  final: a conferência roda a cada montagem e o agente seguinte sabe onde mexer.
- **Contas portadas do código do site sem alteração** e conferidas contra a página no ar.

O que ainda pede atenção:

- **O céu com o horizonte não é a abertura de toda página.** Depois de ver o site inteiro refeito
  com o mesmo céu no topo, o dono disse: "não quero que o hero com essa imagem do horizonte seja
  assim em toda tela, assim acaba perdendo criatividade". O céu fica para a home, a calculadora de
  preço teto (aprovada assim) e os fechos. Cada outra página abre com uma ideia própria, tirada do
  assunto dela, e duas páginas da mesma família não repetem a mesma abertura. Repertório (ver
  "Aberturas" logo abaixo).
- Os textos de busca de várias páginas têm "grátis", "cartão" ou "cobrança". Ficaram como estão;
  trocar é decisão do dono, porque mexe em busca.

## Aberturas: um repertório para não repetir o céu

Todas usam a mesma base (papel e tinta, serifa leve, a bandeirinha, a noite azul da conversa), mas
cada uma é uma cena diferente. Escolha a que nasce do assunto da página; se a família já usou uma,
use outra.

- **Papel e número.** Papel claro, o número da página gigante em tinta e uma peça viva grande ao
  lado (um cartão, um celular de conversa). Calma, Decade pura.
- **A noite em faixas.** O azul-escuro da conversa com as barras grossas da bandeira de faixas
  virando um gráfico de verdade (como o topo da carteira).
- **Fios.** Linhas brancas finas, uma por unidade do dado, que se juntam ou se separam; um pulso de
  luz passa. Robusta e moderna.
- **A palavra como janela.** Uma palavra ou número enorme em papel, com o dado aparecendo por dentro
  das letras.
- **A matriz.** Uma grade de pontos ou ladrilhos em tela cheia (setores, correlação, calendário),
  onde cada ponto é um item real e o mouse acende um de cada vez.
- **A linha do tempo.** Um calendário ou régua horizontal ocupando a tela, com os eventos marcados
  (datas com, vencimentos, pagamentos).
- **Gotas de luz.** Pagamentos como luzes que caem e se acumulam, do tamanho do valor.
- **O leque.** Os 2.000 caminhos saindo de um ponto (só onde o assunto é o futuro ou o risco).
- **A conversa.** Um celular grande ou a própria conversa em tela, respondendo à pergunta da página.
- **O mapa.** Um treemap ou mosaico em tela cheia (para composição: setores, carteira, índice).
- **Texto puro.** Para leitura (termos, privacidade, guias longos): só a tipografia, o índice e muito
  papel, com a bandeira-rio marcando a seção.

Aberturas que os agentes inventaram na segunda rodada e que entraram no repertório (ainda sem o
aval do dono, uma a uma):

- **A estante** (guias): cada guia é uma lombada da altura do tempo de leitura; a busca acende.
- **A órbita** (metodologia, setor de bancos): itens em anéis; a distância do centro é um dado.
- **Os anéis do ano** (dividendos mensais): um anel por ativo, um arco aceso por mês com pagamento.
- **A curva** (Tesouro): cada título no vencimento e na taxa, uma curva por indexador.
- **A folha** (planilha): o papel vira uma grade de planilha com a folha do arquivo no meio.
- **Um fio só** (como funciona): uma linha de tinta atravessa a página e muda a cada passo.
- **Os fios dos bancos** (assinar): os bancos soltam feixes que se juntam na bandeirinha.

Onde cada uma está: `_design-aportou/paginas/` do repositório Redentia, com o motivo de cada
escolha no `NOTAS.md` da família.

## Responsividade

Toda queixa de responsividade destas páginas veio de um caso que ninguém tinha olhado. Antes de
mostrar, fotografe em pelo menos cinco tamanhos: celular em pé (390×844), tablet em pé (768×1024),
notebook baixo (1180×700 ou 1280×800), computador (1440×900) e tela grande (1920×1080). Vale também
o celular deitado quando a abertura tem texto sobre o céu.

- **Meça o texto do topo pela altura, não só pela largura.** Em tela deitada o título, o número e
  a linha desciam até o sol. Use `min(vw, vh)` nos tamanhos (`clamp(72px, min(14vw, 20vh), 220px)`)
  e margens em `vh`, para o bloco terminar antes de 45% da altura.
- **Nada em cima do sol,** nem pílula, nem etiqueta. No celular a pílula vai para o pé do quadro.
- **Peça ao lado do texto só quando há largura de verdade.** A conta presa ao lado de "Como
  calcular" ficava com os rótulos quebrando entre 1240 e 1500 px; passou a ir para o lado só a
  partir de 1500. Com a lateral da conversa aberta, o conteúdo perde uns 400 px: entre 1100 e
  1400 as grades de duas colunas viram uma.
- **Lateral fixa tem um mínimo.** Abaixo de 360 px de largura a conversa fica espremida; quando
  não cabe, ela vira doca, em vez de encolher.
- **Tela baixa é um caso próprio.** Use `max-height` para encolher a abertura da conversa, cortar
  sugestões e tirar avisos secundários.
- **Regra de base depois de regra de tamanho vence.** Uma `display: none` escrita depois do bloco
  de `@media` apagou a marca "na conversa" em todos os tamanhos. Ponha as regras de base antes.
- **A emulação de tamanho do painel do aplicativo engana observadores de rolagem.** Com a tela
  emulada, a seção "vista" saía trocada; no tamanho real estava certa. Confira no tamanho real ou
  no navegador sem janela.

## Texto

- Frases curtas, de quem fala com a pessoa: "Toda a sua carteira, em um só lugar", "Ela avisa. Você
  não precisa vigiar", "Pergunte. Ela responde com números".
- **Nada de pagamento no caminho da conversão:** não escreva cartão, cobrança, grátis, preço ou
  teste na página, nos botões nem no quiz. Decisão do dono, depois de ver o cadastro cair.
- O botão principal de quem chega é "Conectar minha carteira" ou "Criar conta". Nas telas de aviso
  e de pergunta, o botão é o verde do WhatsApp ("Receber no WhatsApp", "Perguntar no WhatsApp").
- Toda resposta com número de mercado termina dizendo que é uma conta, não uma recomendação.
- **O aviso regulatório** ("A Aportou não é corretora nem consultoria de valores mobiliários") saiu
  do protótipo a pedido, mas é obrigatório no site. Ao levar algo ao ar, pergunte onde ele mora.
- Só afirme o que tem fonte. Número de exemplo fica marcado como ilustração.

## O que já foi recusado

Reconheça o padrão antes de repetir.

| O que foi feito | O que ele disse |
|---|---|
| Home como filme de rolagem, manchete de ansiedade | "não, você viajou" |
| Paleta creme e cobalto, tudo em Figtree, sem serifa | "eu gostei mais de antes, pode voltar" |
| Emblema da bandeira em cima do título do herói | "pode tirar daqui" |
| Bolinhas com sigla no lugar dos logos dos bancos | "coloque as logos" |
| Logos dos bancos coloridos | "mais no estilo do site, nesse visual mais sóbrio" |
| Bandeira dentro de um cartão branco | "deixe só a bandeirinha mesmo, mudando de cor, tipo o rio" |
| Bandeira num ladrilho de vidro no fecho | "ficou feia" (entrou o logo grande) |
| Peças empilhadas numa página corrida | "deixe como seções, um scroll e já vai para a próxima" |
| Cena dos 2.000 pedindo muita rolagem | "faça eu precisar dar menos scroll" |
| A cena inteira tocando sozinha num gesto só | "ficou muito rápido"; o problema era o começo lento |
| Frases correndo em esteira atrás dos cartões | "meio esquisito"; entraram as faixas da bandeira |
| Faixas paradas | "seria legal ter movimento" |
| Exemplo de conversa num cartão baixo | pediu "mais impactante", como um celular |
| Linha de rodapé com aviso de protótipo | "pode remover isso" |
| Calculadora no céu com régua, legenda e painel grande de vidro | "não gosto do header ser o horizonte"; depois voltou atrás: o problema era o excesso |
| Calculadora em papel, em torno da empresa, com gráfico, selo, abas e cartões na dobra | "ficou feio, muita informação"; "pode ser mais igual antes", com paz e simplicidade |
| Cinco campos para preencher na primeira tela da calculadora | "seria legal se eu só selecionasse a ação, sem colocar mais nenhum dado" |
| Tela de carteira só com seções calmas, sem conversa | "precisa ter o chat sempre na sidebar, se não fica pouca informação" |
| Conversa numa caixa branca encostada na lateral | "precisa ser mais uau, tipo a Decade, e parecer mais integrado" |
| Conversa que segue a rolagem sem avisar | "isso precisa ficar mais claro" |
| Lateral da conversa encolhendo em tela estreita | "tem cenários dele ficando muito espremido" |
| Doca da conversa como bloco azul-escuro com rótulo e botão branco | "achei feio isso"; virou uma pílula branca, como o menu |
| Etiqueta preta "NA CONVERSA" em mono, com ponto pulsando, ao lado do título | "isso está feio"; virou a bandeirinha em ladrilho azul antes do título |
| Bandeirinha dentro de um ladrilho azul como marca de foco | "deixe sem essa box"; virou a bandeira-rio, sem caixa |

O fio comum: ele quer menos coisa, mais limpa, com a marca presente pela bandeira e pelo céu, e
movimento que começa na hora em que a tela chega.

## Movimento

- Tudo que se mexe começa quando a tela entra, sem espera. Demora no início foi lida como lentidão.
- Curva padrão: `cubic-bezier(.2,.8,.2,1)`. Entradas de 0,5 a 1,1 s.
- Desenho quadro a quadro só enquanto a peça está na tela (`IntersectionObserver`).
- Quem pede menos movimento no sistema vê os estados finais, sem animação.
- No celular (até 860px): sem rolagem em passos, colunas empilhadas, sem a segunda órbita, e o
  celular de conversa com altura fixa.

## Antes de levar ao site

O que existe é um protótipo solto, sem ligação com o site real. Para virar página de verdade faltam
os links reais, o texto para busca, o aviso regulatório, a medição de cliques e os componentes do
site (login, quiz). Nada vai ao ar, vira pedido de revisão de código ou troca a página em produção
sem o dono pedir. Não foi testado em trackpad real, Safari nem celular físico: diga isso ao
entregar.

## Arquivos

- `assets/home/`: a home inteira num arquivo (`index.html`), os seis logos de banco em `logos/` e o
  servidor local (`servir.mjs`).
- `assets/calculadora/index.html`: a página do preço teto, com o topo no céu, a serra da ação, a
  biblioteca em capítulos e a conta presa ao lado do texto.
- `assets/carteira/`: a tela de carteira (`index.html`), as três fontes de que ela é montada
  (`carteira.html`, `carteira.css`, `carteira.js`) e o montador (`montar.py`, que lê a home).
- `scripts/validar.mjs` (com `scripts/_navegador.mjs`): o validador descrito em "Validar nos
  mínimos detalhes".
- `evals/`: o caso de teste da calculadora de preço teto, usado para medir a skill.
- `references/pecas.md`: onde está cada peça dentro das páginas, como funciona, o que ajustar e as
  pegadinhas. Leia a parte da peça que for usar.
