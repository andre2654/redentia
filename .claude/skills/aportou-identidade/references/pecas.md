# As peças, uma a uma

Onde está cada peça em `assets/home/index.html`, como funciona, o que ajustar e o que já deu
errado. O arquivo é um só: estilo no começo, marcação no meio, script no fim. Ache as peças pelos
comentários citados abaixo (procure o texto, não o número da linha, que muda).

## Sumário

1. A base e os utilitários
2. O logo e a bandeira
3. O céu (amanhecer e entardecer)
4. A abertura e as órbitas
5. A frase que acende
6. A bandeira-rio
7. A tela cheia com painel
8. A bandeira de faixas
9. O celular de conversa
10. A cena dos 2.000
11. A rolagem em passos
12. Comece, calculadoras, perguntas
13. O fecho
14. Pegadinhas gerais
15. A serra e a serrinha
16. A calculadora
17. A carteira e a conversa integrada

## 1. A base e os utilitários

Comentário de abertura do estilo ("Home da Aportou no espírito da Decade"). Variáveis em `.ad`:
`--papel`, `--painel`, `--tinta`, `--cinza`, `--claro`, `--fio`, `--azul`, `--noite`, `--serifa`,
`--mono`. Utilitários: `.ad-serifa` (título), `.ad-mono` (rótulo), `.ad-borda` (margem lateral
`clamp(16px, 2.4vw, 36px)`), `.ad-bt` com `--tinta`, `--claro`, `--vidro`, `--nada`, `--zap`.

No script, `$` e `$$` são atalhos de `querySelector`; `reduz` é verdadeiro quando a pessoa pede
menos movimento; `fx(p, a, b)` devolve 0 a 1 entre dois pontos do percurso.

## 2. O logo e a bandeira

O logo real está em linha, em `.ad-marca` (menu) e `.ad-fecho-logo` (fecho), com
`viewBox="-2 -40 681 178"`: letras em traço (`stroke="currentColor"`, largura 25) e a bandeira do
"t" preenchida. Trocar a cor do logo é trocar `color`.

O caminho da bandeira sozinha, usado em toda parte:

```
viewBox="404 -12 74 60"
M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z
```

Formas aprovadas: `.ad-emb--azul` (ladrilho azul com a bandeira branca, avatar da Aportou; tamanho
por `--t`), `.ad-rio` (seção 6), `.ad-faixas` (seção 8), o logo grande (seção 13). O ladrilho
branco e o de vidro (`.ad-emb`, `.ad-emb--vidro`) continuam no estilo, mas foram recusados como
destaque: não use em cima de título.

## 3. O céu

Comentário "a atmosfera: o céu e a água parada, desenhados na placa de vídeo". Um
`<canvas class="ad-ceu" data-hora="0">` dentro de `.ad-quadro`; `data-hora="1"` dá o entardecer.
O sombreador recebe `r` (tamanho), `t` (tempo) e `m` (0 amanhecer, 1 entardecer): céu em três
tons, sol no horizonte (`hz = .43`), nuvens e ondulação por ruído.

- O `.ad-quadro` tem um degradê de fundo igual ao céu: é o que aparece se a placa de vídeo falhar.
- `.ad-grao` por cima dá a textura; sem ele o céu fica com cara de plástico.
- Cada céu só pinta enquanto está na tela.
- Para um tom novo, mexa nos três `mix(...)` de `alto`, `meio` e `luz`, não nas cores do CSS.

## 4. A abertura e as órbitas

Comentário "1. a abertura: a atmosfera viva dentro de uma moldura". `.ad-abre` tem 100svh com 8px
de respiro; dentro, o quadro de cantos 14px. Título no centro a 33% da altura, entrando palavra
por palavra com desfoque. Embaixo à esquerda, `.ad-abre-pe`: cartão de vidro pequeno (`.ad-mini`),
uma frase e dois botões.

As órbitas são duas elipses finas inclinadas (`.ad-orbita`, `.ad-orbita--2`); cada `.ad-astro` é um
logo de banco de 26px em cinza com o nome ao lado, e o script calcula a posição na elipse a cada
quadro. No celular a segunda órbita some e a primeira passa a 150vw.

Não ponha emblema acima do título: foi pedido para tirar.

## 5. A frase que acende

Comentários "2. a frase que acende, sobre o escuro" e "a frase que acende com a rolagem e os três
aros". Seção alta, escura (`--noite`), com palco preso. O script reparte a frase em palavras e
acende cada uma conforme a rolagem; depois entram três aros (Junta, Acompanha, Avisa).

## 6. A bandeira-rio

`.ad-rio`, na seção "3. a virada para o claro". É um `<span>` com a bandeira como máscara e um
degradê largo que corre por baixo (`ad-rio`, 11 s) enquanto a forma tremula (`ad-tremula`). Fica
sozinha, sem cartão, acima do título "Seu dinheiro, com clareza".

## 7. A tela cheia com painel

Comentário "4. as quatro peças". `<section class="ad-peca ad-borda" data-peca>` ocupa 100svh:

- `.ad-peca-topo`: grade de três colunas com o título (`h3`, serifa), uma frase de apoio e o botão.
- `.ad-painel`: o resto da altura, fundo `--painel`, cantos 8px, peça centralizada e a legenda
  `.ad-ilus.ad-mono` embaixo à esquerda.

Ao chegar, a seção recebe `--v: 1` e a peça sobe (comentário "cada peça toca ao chegar"). O
atributo `data-peca` é o que faz a tela virar uma parada da rolagem em passos.

O cartão da carteira (`.ad-cartao` com `.ad-mapa`) é hoje a peça mais simples das quatro; se for
mexer em alguma, comece por ela.

## 8. A bandeira de faixas

Comentário "a bandeira de faixas atrás dos painéis claros". Um `<canvas class="ad-faixas">` como
primeiro filho do `.ad-painel`.

- `BAND` lê o contorno da bandeira uma vez: para 200 colunas, onde ela começa e acaba.
- `camada(f, s, o)` desenha barras verticais só onde há bandeira; cada barra sobe e desce por duas
  ondas somadas, com amplitude que cresce do mastro (esquerda) para a ponta. Uma luz azul percorre
  as barras.
- `pintarFaixas` desenha duas camadas: ao fundo, barras de 3px a cada 11px, mais apagadas; à
  frente, barras de 5px a cada 17px.
- Cada painel tem a sua `fase`, para as bandeiras não se mexerem juntas.

Para ajustar: `forca` (opacidade), `passo` e `barra` (densidade), os dois `Math.sin` (força e
velocidade do tremular). A bandeira é maior que o painel de propósito: cortada pelas bordas, lê-se
como onda. A versão anterior, de frases correndo em esteira, foi recusada.

## 9. O celular de conversa

Comentários "o celular da conversa" (estilo) e "a conversa no celular" (script).

```html
<div class="ad-fone" data-fone>
  <header class="ad-fone-topo"> ladrilho azul · Aportou · linha de apoio · ícone do WhatsApp </header>
  <div class="ad-fone-corpo">
    <p class="ad-msg ad-msg--dia" data-m="dia">Quinta, 9h12</p>
    <div class="ad-msg ad-msg--ela" data-m="ela"><small>Aportou</small>texto
      <div class="ad-msg-barra"><i style="--w: 52.3%"></i><u style="--x: 100%"></u></div>
      <div class="ad-msg-leg"><span>Hoje</span><span>Teto</span></div></div>
    <p class="ad-msg ad-msg--eu" data-m="eu">Pergunta da pessoa</p>
  </div>
  <footer class="ad-fone-pe"><span class="ad-fone-campo" data-campo>Pergunte o que quiser</span> botão verde </footer>
</div>
```

`tocarFone` percorre as mensagens na ordem da marcação: `eu` é escrita letra a letra no campo e
sobe como balão; antes de `ela` aparecem os três pontinhos; `dia` entra direto. A mensagem só
ocupa lugar quando chega (`display: none` até ganhar `.ad-on`), e o corpo alinha embaixo, então a
conversa cresce para cima como num mensageiro.

- A barra: `--w` é o quanto enche, `--x` a posição da marca.
- 420 × 680 no computador; no celular a altura é fixa em 672px e o painel tem 720px, senão a
  primeira linha corta.
- Quatro ou cinco mensagens é o limite que cabe sem cortar. Confira `scrollHeight` do corpo.
- O botão da tela (no `.ad-peca-topo`) é `.ad-bt--zap`.

## 10. A cena dos 2.000

Comentários "a cena dos 2.000" (estilo e script). É o momento de espanto da página; use uma vez.

`#ad-c2k` tem 400svh e um palco preso (`.ad-c2k-palco`). `cena2000()` lê o percurso `p` de 0 a 1 e
grava variáveis no palco:

| Trecho de `p` | O que acontece |
|---|---|
| 0 a .05 | a luz carrega e a câmera mergulha nela (`--zoom`, `--cx`) |
| .05 a .16 | o clarão e a onda fina saem do ponto (`--flash`, `--onda`) |
| .05 a .32 | os 2.000 caminhos nascem, cada um na sua velocidade; o contador sobe |
| .40 a .60 | o "2.000" gigante vira janela: o leque só aparece por dentro dos números |
| .70 a .97 | o ponto do número cresce e abre a tela para o claro (`--abre`) |

- `prepararLeque()` gera os caminhos com semente fixa, para o desenho ser sempre o mesmo.
- `desenharAte(e)` traça um caminho por vez com `globalCompositeOperation = 'lighter'`. Traçar o
  grupo inteiro de uma vez apaga o brilho: a sobreposição deixa de somar.
- A janela é uma camada preta com `mix-blend-mode: multiply` e texto branco.
- A íris é um círculo separado (`#ad-iris`) posicionado por `ancorarJanela()` sobre o ponto do
  número. Escalar o texto gigante em vez disso fez metade do palco parar de pintar.
- A onda é um anel fino de 480px escalado de 0,06 a 5,7; um anel grosso parecia um borrão.

## 11. A rolagem em passos

Comentário "a rolagem em passos". Só no computador (a partir de 861px) e sem movimento reduzido.

- `paradas()` lista as paradas: o topo de cada `[data-peca]` e, na cena dos 2.000, quatro pontos
  (`p` = 0, .34, .67 e 1).
- `gesto(sentido)` trata roda e teclado; `viajar(y, dura, ...)` faz a viagem; `trocando` trava
  gestos novos enquanto a viagem acontece.
- `filme()` toca sozinho o começo da cena ao chegar (`QUADROS`), para a explosão não esperar a
  pessoa rolar. Dali em diante é um gesto por tempo.

O encaixe nativo do CSS foi tentado e largado: com rodadas curtas da roda ele volta para a tela
anterior. Fora da faixa das paradas (antes de `.ad-clareza`, depois de `.ad-comece`) a rolagem é a
normal do navegador.

## 12. Comece, calculadoras, perguntas

- "5. comece em instantes": três `.ad-passo`, cada um com uma imagem em degradê nas cores do céu e
  um cartão de vidro por cima.
- "6. o que não pede conta": lista de fios, cada linha um link com seta.
- "7. perguntas": sanfona com `<details>`; funciona sem script.

São as seções calmas. Não precisam de espetáculo, mas seguem a tipografia e as margens das outras.

## 13. O fecho

Comentário "8. o fecho: a mesma água, agora no fim da tarde". 100svh, o céu com `data-hora="1"`,
título, uma frase, um botão e o logo grande (`.ad-fecho-logo`) de ponta a ponta no pé, branco, com
a bandeira em `#ffd2a8`. Não há rodapé depois dele.

## 14. Pegadinhas gerais

- **Especificidade.** O zerador `.ad p { margin: 0; padding: 0 }` e `.ad a { color: inherit }`
  vencem regras de uma classe só. Quando um espaçamento ou uma cor "não pega", escreva
  `.ad .ad-coisa`.
- **Variável de rolagem.** O script só grava números (`--p`, `--v`); quem anima é o CSS com
  `calc()`. Mantém a página legível sem script.
- **Desenho em tela.** Limite a densidade de pixels a 2 e refaça as medidas no `resize`.
- **Fotografar.** Use `scripts/validar.mjs` desta skill: ele fotografa cada seção em seis
  tamanhos e mede o que dá para medir.
- **Sobras.** O estilo ainda tem regras de versões antigas (`.ad-aviso`, `.ad-fala`, `.ad-resp`,
  `.ad-doismil`); não as use como modelo.

## 15. A serra e a serrinha

**A serra** (calculadora: comentário "a linha do preço ao fundo"; carteira: "a serra do topo"). Um
`<canvas>` por cima do céu, do tamanho do quadro. A série ocupa a faixa entre 50% e uns 73% da
altura, de modo que cruza o sol. O corpo é um degradê azul-escuro (`rgba(9,16,58,.8)` até zero) que
se desfaz antes do ponto de hoje (um `destination-out` com degradê horizontal), o contorno é branco
a 70% com 1,2 px, e o ponto final tem um halo. Ela vai até uns 80% da largura (58% no celular, na
calculadora) para sobrar lugar para as etiquetas, que são HTML posicionado pelo script. A série dos
protótipos é um passeio de semente fixa (o mesmo código dá sempre a mesma serra) e está marcada
como ilustração; no site vem do histórico real.

**A serrinha** (`.ad-serrinha` na calculadora, `.ct-serrinha` na carteira). Um SVG de 132×30 por
linha de lista, com o mesmo passeio em 60 pontos: um caminho preenchido por um degradê e um
contorno de 1 px com `vector-effect: non-scaling-stroke`. Fica a 55% de opacidade e acende em azul
quando o ponteiro passa. No celular encolhe para 72 a 84 px.

## 16. A calculadora

`assets/calculadora/index.html`. O topo é `.ad-pt` com o quadro do céu; procure o comentário "o topo
no céu, calmo". As regras estão em blocos sucessivos no fim do estilo, na ordem em que a página foi
afinada, e os últimos vencem: "revisão cena a cena", "responsividade", "celular deitado". Ao partir
dela, junte esses blocos em vez de empilhar mais um.

- A pílula de vidro (`.ad-pt-vidro`) só tem a pergunta e a escolha da ação.
- Os campos estão em `<details class="ad-pt-meus">`, no cartão dos métodos.
- A biblioteca: `.ad-bib` (índice), `.ad-cap` (capítulo), `.ad-san` (sanfona), `#lista-acoes` (lista
  com a serrinha), `.ad-como` (texto com a conta presa ao lado a partir de 1500 px).
- O texto de busca foi copiado por script da página do site; não redigite.

## 17. A carteira e a conversa integrada

`assets/carteira/`. Classes com prefixo `ct-`. Edite `carteira.html`, `carteira.css` e
`carteira.js` e rode `python3 montar.py`.

**As seções.** `#topo` (céu, total, serra), `#onde` (mapa `.ct-mapa` e bancos), `#ativos` (lista
`.ct-ativos`, cada linha com `data-cod`), `#renda` (proventos: `.ct-prov-barras`, doze `<li>` com
`--h` e `data-mes`; a de dezembro leva `.ct-prov-vem`), `#correlacao` (`.ct-corr`, uma grade de
botões `.ct-corr-c` com `data-par`, `--t` para o tamanho e `--o` para a opacidade; negativos levam
`data-neg` e a cor quente), `#futuro` (o leque em `#ct-leque`). Cada seção com `data-chega` ganha
`.ct-chegou` ao entrar, e é isso que dispara barras, pontos e mapa.

**A conversa** (`#ct-chat`, comentário "a conversa da lateral" no script):

- `P` é o dicionário de perguntas: cada uma tem a resposta e, se houver, o seletor do trecho da
  página que ela acende.
- `TELAS` diz quais perguntas aparecem em cada seção; `ROTULO` dá o nome que vai no cartão.
- Dois observadores com `rootMargin: '-45% 0px -45% 0px'` decidem a seção em foco (a que cruza o
  meio da janela). `sugerir(mudou)` troca as perguntas, o cartão, o texto do campo, a marca
  `.ct-foco` na seção e, se mudou, faz o cartão piscar.
- `acender(seletor)` rola até o trecho e põe `.ct-luz` nele por 2,6 s. Em tela estreita só o botão
  "Ver na carteira" acende, porque acender fecha a conversa.
- Clicar numa linha de `.ct-ativos` chama `lerLinha` e torna o ativo o assunto; as perguntas e as
  respostas dele saem de `doAtivo`, montadas com os números da própria linha.
- A doca (`#ct-doca`) e o véu (`#ct-veu`) só existem abaixo de 1100 px; `body.ct-aberta` abre a
  conversa por cima.

Pegadinhas daqui: as respostas são prontas e os números são de exemplo, coerentes entre si (bancos
e classes somam o patrimônio; os doze meses somam o total de proventos); ao trocar um, troque os
que dependem dele. A frase de calma do topo convive com um aviso de concentração na conversa: no
site, decida com o dono qual das duas vale enquanto o aviso durar.

**A marca de foco** (`.ct-aqui.ad-rio`). A bandeira-rio da landing, sem caixa, inserida pelo script no começo
de cada `h2` de seção (e do título do futuro). Fica com largura zero e invisível; quando a seção
recebe `.ct-foco`, abre para `.66em` de altura (uma letra do título) e entra crescendo.
Pegadinha: a etiqueta antiga tinha `font-size: 10px`; como o ladrilho é medido em `em`, herdá-la
encolhia a marca a um pontinho. Fixe `font-size: inherit` nela.
