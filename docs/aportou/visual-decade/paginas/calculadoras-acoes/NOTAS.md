# Calculadoras de ações e de imposto, na identidade nova

Sete protótipos, servidos com `node servir.mjs 3513` de dentro desta pasta. Todos partem da página do preço teto
aprovada (skill `aportou-identidade`, `assets/calculadora/`): a mesma bandeira de faixas atrás do cartão da conta, a
mesma biblioteca em capítulos, o mesmo fecho ao entardecer. Desde 12/12 só o preço teto abre no céu; as outras seis
têm cada uma a sua abertura (seção seguinte).

## Segunda rodada (12/12): uma abertura por página, sem o céu

O dono viu o site inteiro abrindo com o mesmo céu e pediu outra coisa ("assim acaba perdendo criatividade"). O céu
saiu do topo de seis páginas; fica no preço teto (aprovado assim) e nos fechos. Cada abertura nasce do assunto da
página, nenhuma repete outra da família, e todas mostram o número e a escolha principal sem rolar. O que vem depois
da abertura (o cartão da conta, a biblioteca, o fecho) não mudou. O estilo comum das aberturas (quadro, título
pequeno, número gigante, linha de apoio e a pílula em papel e em noite) está em `_base/aberturas.css`; o desenho de
cada cena está no molde da página.

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| preco-teto (referência) | o céu com a serra da ação | aprovada pelo dono; não mudou |
| preco-teto-bazin | **papel e número**: o teto gigante em tinta e, ao lado, a divisão de Bazin viva num cartão (o dividendo em cima, os 6% embaixo, o teto depois do igual) e uma régua com a folga entre o preço de hoje e o teto | o método é uma divisão só; a página mostra a própria conta, não uma paisagem |
| preco-teto-fii | **a linha do tempo**: em painel bege, os doze meses numa régua, cada rendimento um traço curto com o seu ponto; ao lado, os doze empilhados numa coluna que é a soma do ano, com "÷ 6% = R$ 20,00" | o FII paga todo mês; o teto é a soma de doze pagamentos dividida pelo yield. O mouse num mês acende o mês e o seu pedaço na pilha |
| dividend-yield | **gotas de luz**: na noite azul, cada pagamento é uma gota que cai e se junta à água; o nível da água é a resposta da pergunta escolhida, contra fios pontilhados (3% baixo, 6% bom, 10% excelente; a renda daqui a anos; a meta) | dividend yield é o quanto os pagamentos enchem em relação ao preço; a pílula troca a pergunta e a água sobe ou desce até a nova resposta |
| imposto-renda | **a noite em faixas**: a bandeira da marca em barras grossas é o lucro do mês, e a ponta quente de cada barra é a parte do imposto (15% no swing, 20% no day trade; some quando isento, apaga no prejuízo) | o IR é uma fatia do lucro; a pílula swing/day faz a ponta quente crescer. O mouse numa faixa diz "De cada R$ 100 de lucro, R$ 15 vão para o DARF" |
| ir-dividendos-jcp | **o mapa**: em papel, um mosaico do que a empresa pagou, com áreas do tamanho do valor: uma coluna para dividendos e outra para JCP, cada uma partida no que fica (tinta e azul) e no retido (o quente do sol) | a pergunta é de composição: quanto do que foi pago fica com você. Área pequena perde o rótulo, e o mouse o devolve numa dica |
| acoes | **a palavra como janela**: o código da ação (ITUB4) em serifa enorme, e dentro das letras o patrimônio mês a mês subindo do pé; o fio pontilhado é o que saiu do bolso | o simulador é sobre "se eu tivesse investido nessa ação"; o nome dela vira a janela por onde se vê o que teria acontecido. O mouse na palavra é um fio com o mês e o valor |

Duas aberturas são escuras (dividend-yield, imposto-renda) e quatro claras, para a família não virar uma noite só.

## Como está montado

- `preco-teto/index.html`: a página aprovada copiada inteira. Só ganhou o bloco "acabamento" no fim do estilo e o
  script que não deixa número partir em duas linhas (ver "O que mudou na referência").
- As outras seis são montadas por `_fontes/montar.py` a partir de um molde escrito à mão (`_fontes/<pagina>.html`)
  e do texto de busca copiado por script da página atual do site (`_fontes/extraido/<pagina>.json`, gerado por
  `_fontes/extrair.mjs` sobre o HTML renderizado de aportou.com.br, sem rodar script). Para mudar uma página, edite
  o molde e rode `python3 _fontes/montar.py`; não edite o `index.html` montado.
- `_fontes/conferir.py` compara cada página montada com a do site: title, description, canonical, og:title, JSON-LD
  (sem o Organization global, como na referência), títulos H1 a H4 na mesma ordem, cada parágrafo, item, pergunta e
  resposta, e cada link interno. `_fontes/ignorar.json` lista o que ficou de fora de propósito (abaixo).
- `_base/`: o estilo e o script comuns. `aportou.css` e o céu, a bandeira de faixas, o leque e o "ver todas" de
  `aportou.js` foram copiados por script da referência; `familia.css` tem o topo já consolidado (os blocos que na
  referência estão empilhados, juntos), o cartão da conta com a frase de campos, as abas, o resultado, as barras e a
  tabela; `acabamento.css` tem o que o validador pediu; `inteiro.js` impede valor partido em duas linhas.
- A serra (a paisagem que é a conta) virou uma peça só, `AD.serra`, generalizada da referência: contorno branco,
  corpo em sombra azul, fios de luz pontilhados para as réguas, etiquetas em HTML e, quando a conta tem proventos,
  gotas de luz que caem da serra na água.

## O que cada página virou (uma linha por cena)

### preco-teto (a referência)
1. Céu com a serra da ação e o fio do teto, o preço teto médio gigante, a pílula ITUB4 / PETR4.
2. Os quatro métodos num cartão branco sobre a bandeira de faixas; "Usar os meus números" fechado.
3. A banda escura dos 2.000 cenários.
4. Biblioteca em quatro capítulos (por ação, entender, dúvidas, ir além), com a serrinha em cada ação e a conta de
   Bazin presa ao lado de "Como calcular" a partir de 1500 px.
5. Fecho ao entardecer.

### preco-teto-bazin (`/calculadora/preco-teto/bazin`)
1. Papel e número: o teto gigante em tinta, "Hoje · Teto", a pílula ITUB4 / PETR4 (os mesmos números de exemplo da página-mãe) e, ao lado, a divisão de Bazin viva num cartão com a régua da folga.
2. "Calcular": a resposta curta do método, a frase com preço e dividendo como campos, o teto, a diferença na frase
   do site (`linhaDiferencaPrecoTeto`) e as duas barras na mesma escala.
3. A banda dos 2.000 cenários (título em parágrafo, porque o site não tem esse H2 aqui).
4. Entender: "Como funciona" aberto, com a fórmula viva presa ao lado (os números da conta de cima); "Limitações"
   fechado; o exemplo hipotético de R$ 1,20 em fios, com a conta em serifa.
5. Perguntas, páginas relacionadas, os outros métodos, a trilha.
6. Fecho: "Durma sabendo como a sua carteira está".

### preco-teto-fii (`/calculadora/preco-teto/fii`)
1. A linha do tempo: os doze rendimentos numa régua de meses e empilhados na soma do ano; o preço-teto gigante do exemplo hipotético de R$ 1,20; a pílula escolhe o yield (6, 8, 10%).
2. O cartão: "A fórmula." em sanfona, "Calcule." com o ticker opcional, a frase com rendimentos, yield e cotação
   opcional, o resultado e, com cotação, a distância até o teto.
3. Entender (como calcular aberto, o que a conta não faz), perguntas, "Veja também", a trilha.
4. Fecho com o convite que já existe na página do site ("Compare com o que a sua carteira rendeu").

### dividend-yield (`/calculadora/dividend-yield`)
1. Gotas de luz na noite: a pílula "Quanto rende em dividendos" (Em %, Por mês, Quanto preciso) e a água que sobe até a resposta, contra as faixas do DY, a renda futura ou a meta.
2. O cartão com as cinco contas do site em abas (DY simples, on cost, projeção, renda mensal, quanto preciso), a
   frase de campos de cada uma, o resultado com os textos do site e a régua do DY em quatro faixas (no on cost, a
   marca de hoje embaixo). Nos modos em reais, as linhas da conta e o "e se" do aporte dobrado.
3. A banda escura com "Veja como essa conta se adapta à sua vida.".
4. Biblioteca: os 22 cenários (oito à vista; os que têm números abrem a conta preenchida sem sair da página) e a
   tabela de quanto investir para ter renda; entender em dez sanfonas; as 17 perguntas; termos, rankings,
   ferramentas, fonte, trilha.
5. Fecho: "Compare o dividend yield da B3", com o ranking como pedido.

### imposto-renda (`/calculadora/imposto-renda`)
1. A noite em faixas: a bandeira em barras é o lucro, a ponta quente é o imposto; o imposto gigante, o DARF e o vencimento numa linha; a pílula troca swing trade e day trade; a legenda diz quanto vai e quanto fica.
2. O cartão: abas, a frase com o mês, as vendas e o lucro ou prejuízo, os atalhos de vendas, as premissas
   (prejuízo acumulado) fechadas, o resultado com os textos do site, "Informações do DARF" em quatro casas, "Como
   pagar", o "E se…" e "Como funciona o IR sobre ações". O vencimento é o do site (`vencimentoDarf`, último dia útil
   bancário do mês seguinte).
3. A banda escura do convite.
4. Biblioteca: os 10 cenários (abrem a conta preenchida), sete sanfonas de regras, as 15 perguntas e os erros,
   rankings, ferramentas, fonte, trilha.
5. Fecho: "Controle seus investimentos na Aportou".

### ir-dividendos-jcp (`/calculadora/ir-dividendos-jcp`)
1. O mapa: o líquido gigante e, ao lado, o mosaico do que a empresa pagou (o que fica e o retido, em áreas do tamanho do valor); a pílula escolhe um dos exemplos do site (R$ 1.000 e JCP, R$ 50 mil, R$ 60 mil).
   alto de cada feixe e o limite de R$ 50 mil como fio pontilhado. O líquido gigante; a pílula escolhe um dos
   exemplos do site (R$ 1.000 e JCP, R$ 50 mil, R$ 60 mil).
2. O cartão: a frase com dividendos e JCP, atalhos, o líquido, a nota do site, "O que fica e o que é retido" em
   tabela, a linha dos avisos da base, o aviso legal e três leituras.
3. Exemplos (abrem a conta preenchida), "De onde vem a conta" aberto, as perguntas, "Continue a leitura", trilha.
4. Fecho: "Toda a sua carteira, em um só lugar".

### acoes (`/calculadora/acoes`)
1. A palavra como janela: o valor de hoje gigante, a pílula ITUB4, PETR4, VALE3 e o código da ação em serifa enorme com o patrimônio correndo dentro das letras e o fio do que saiu do bolso.
2. "Simulador de ações": a frase com valor inicial, ações (aceita várias, separadas por vírgula), período, aporte e
   reinvestir ou sacar; o resultado, do bolso, proventos e ganho. "Quanto essas ações pagaram por mês": as duas
   médias em serifa e uma barra por mês (o mouse mostra o mês e o valor).
3. A banda escura do convite.
4. Biblioteca: 14 cenários (abrem a simulação preenchida), nove sanfonas, 15 perguntas, buy and hold e dicas,
   termos, rankings, ferramentas, trilha.
5. Fecho: "Descubra as melhores ações para investir".

## O que foi verificado

- `_fontes/conferir.py`: as seis páginas montadas têm o mesmo title, description, canonical, og:title e JSON-LD do
  site e os mesmos títulos na mesma ordem (bazin 8, fii 6, dividend-yield 33, imposto-renda 51, ir-dividendos-jcp
  12, acoes 62). Todo parágrafo, item e resposta do site está na página, menos o que está listado abaixo.
- O preço teto foi conferido contra a página no ar hoje: os 64 títulos batem, na ordem.
- O validador da skill, nos seis tamanhos, em cada página (resultado no fim deste arquivo).
- As contas são as do site, portadas sem os tipos: `ir-acoes.ts` com o vencimento por dia útil bancário,
  `ir-dividendos-jcp.ts`, `preco-teto.ts` e `preco-teto-diferenca.ts`, e as do `CalcDividendYieldSection.vue`.
- Cada cenário da biblioteca que tem números no endereço abre a conta preenchida e rola até ela, sem sair da página;
  o mesmo vale para abrir a página com esses parâmetros.

## O que ficou de fora, e por quê

- **"Guardar esta conta", e-mail, entrar com Google ou Apple e "Compartilhar"** (dividend-yield, imposto-renda,
  acoes): precisam do servidor, e o texto ao lado diz "Grátis, sem cartão" / "Grátis. Fica salva…", que a skill
  proíbe no caminho da conversão. Sai junto o link de `/institucional/privacy`, que só existia nesse formulário.
- **A lista "Contas guardadas, Resumo das 7h30, Carteira conectada, Pergunte à IA"** embaixo dos convites finais:
  a skill já tirou a lista de vantagens embaixo do convite ("repetia o que o parágrafo dizia").
- **O convite do meio** ("Veja como essa conta se adapta à sua vida."): o H2 ficou; o parágrafo perdeu o "grátis"
  ("Com a conta grátis da Aportou, você…" virou "Na Aportou, você…") e o botão virou "Criar conta".
- **Os avisos da base** (ticker no FII e no IR de dividendos): o protótipo não chama a base. Em vez de inventar
  número, a página diz o que o site diz quando a base não responde.
- **Simulador de ações**: o site usa o histórico da B3; aqui preço e proventos são uma série de exemplo, a mesma
  para o mesmo código, e a página diz isso em três lugares (a legenda da serra, uma linha em mono no cartão e a
  frase do resultado). O parágrafo "Histórico real da B3…" continua, porque é texto de busca e é verdade no site.
- **Preço teto**: a página no ar hoje mudou um pouco desde a referência: a lista das 48 ações virou tabela com a
  coluna "No dia", e entrou um alerta por e-mail ("…Grátis, com a sua conta."). O protótipo mantém a referência
  aprovada (lista com a serrinha, sem o alerta). Os títulos, as perguntas e os links são os mesmos.

## Conflitos de texto de busca com a skill (para o dono decidir)

- H2 com "grátis", mantidos como estão no site: "Simulador de preço teto grátis e online", "Simulador de dividend
  yield grátis e online", "Simulador de IR sobre ações grátis e online". O validador aponta a palavra; é escolha.
- `title` com "Grátis" (preço teto e dividend yield) e descriptions com "Grátis" (dividend yield, imposto-renda,
  ir-dividendos-jcp, acoes): ficaram, como manda o brief. O JSON-LD do Bazin traz `isAccessibleForFree` e uma oferta
  de preço 0, também do site.
- "Histórico real da B3" no simulador (verdade no site, não no protótipo).

## Decisões que são do dono

- O aviso regulatório ("A Aportou não é corretora nem consultoria…") não está nos protótipos, como na referência.
- A pílula do dividend yield (Em %, Por mês, Quanto preciso) repete três das cinco abas do cartão; a do IR repete
  as abas swing e day. A pílula responde a primeira dobra; as abas ficam para quem já desceu. Dá para tirar as abas
  nessas duas.
- A pílula do Bazin usa ITUB4 e PETR4 com os números de exemplo da página-mãe (o site faz o mesmo no código).
- O fecho de cada página ganhou um pedido escrito por mim quando o site não tinha um ("Durma sabendo como a sua
  carteira está", "Toda a sua carteira, em um só lugar"): são frases da skill, não texto de busca, e vão em
  parágrafo, não em H2.

## O que ficou abaixo do resto

- As seis aberturas de 12/12 são peças novas; o dono ainda não viu nenhuma.
- Bazin: o teto aparece duas vezes na primeira dobra (o número gigante e o resultado da divisão no cartão). É a
  mesma conta vista de dois lados; se pesar, o cartão pode terminar no "=" sem repetir o valor.
- FII: em tela grande sobra papel entre o texto e a pilha, de propósito (calma), mas é a abertura mais vazia.
- Dividend yield, "Quanto preciso": quando o que você já tem é pouco perto da meta (R$ 50 mil de R$ 750 mil), a água
  fica rente ao pé e quase só se vê o fio da meta. É a resposta honesta, mas a cena fica rasa.
- Ações: com três ou mais códigos na frase, a palavra vira "ITUB4 +2", e o patrimônio dentro dela é o da carteira
  dividida em partes iguais.
- O IR de dividendos não mostra mais o limite de R$ 50 mil no desenho (o mapa é de composição); o limite fica na
  linha de apoio ("10% sobre o total dos dividendos") e no cartão.
- O simulador de ações aceita vários códigos, mas divide o dinheiro em partes iguais; o site também, mas lá cada
  código tem histórico próprio desde abril de 2021.
- Nada foi testado em Safari, trackpad real nem celular físico.

## Validação (última rodada, 12/12, depois das aberturas novas)

`validar.mjs` da skill, seis tamanhos, uma página por vez, relatório em `<pagina>/validacao/relatorio.html`:

| Página | Achados | O que sobra |
|---|---|---|
| preco-teto | 6 (rodada de 11/12) | não mudou nesta rodada: "grátis" no H2 "Simulador de preço teto grátis e online" (texto de busca), um por tamanho |
| preco-teto-bazin | 0 | |
| preco-teto-fii | 0 | |
| dividend-yield | 6 | "grátis" no H2 "Simulador de dividend yield grátis e online", um por tamanho |
| imposto-renda | 6 | "grátis" no H2 "Simulador de IR sobre ações grátis e online", um por tamanho |
| ir-dividendos-jcp | 0 | |
| acoes | 0 | |

Os 18 que sobram são a mesma escolha consciente: texto de busca do site, que o brief manda manter.

O que as rodadas pegaram e foi corrigido: o cinza de apoio sobre o painel bege da abertura do FII (4,44:1; a
abertura em painel ganhou o mesmo cinza mais escuro do cartão), a aba apertada "DY simples" sem efeito ao passar o
mouse (ganhou cor e o fio da bandeira-rio) e, no celular deitado, os rótulos das faixas do DY encostando na legenda
(em tela baixa só fica o rótulo da resposta).

O que olhei nas fotos, nos seis tamanhos: a primeira dobra de cada página e, no computador, cada pílula clicada
(PETR4 no Bazin, 10% no FII, "Por mês" e "Quanto preciso" no DY, day trade no IR, R$ 60 mil no IR de dividendos,
PETR4 no simulador). Corrigido pelo olho: o `inteiro.js` embrulha valores em reais num `span`, e regras como
`.cima span` pegavam esse invólucro (o valor saía miúdo); o número de quatro dígitos do day trade encostava na
bandeira; a meta do "Quanto preciso" atravessava a pílula (a água agora cabe sempre embaixo da legenda); as gotas do
DY, no celular, caíam por cima do número (agora nascem abaixo da legenda); a linha de apoio do IR de dividendos
partia com o ponto no começo da segunda linha.

### O que mudou na referência (preco-teto)

A cópia da página aprovada deu 4.092 achados no validador. Quase todos (3.583) vinham do conteúdo das sanfonas
fechadas, que o Chrome mede mesmo escondido; o resto era o cinza de apoio sobre o painel bege (4,44:1), o
"Atualizado em" e a legenda da conta em cinza claro, o monograma de 7,5 px, alvos de toque de 19 a 38 px no
celular, links e sanfonas sem efeito ao passar o mouse e dois valores partidos em duas linhas. Tudo resolvido no
bloco "acabamento" (o mesmo de `_base/acabamento.css`) e no script de `_base/inteiro.js`, sem tocar em title, H1,
seções, perguntas, schema nem contas. O `og:title` da referência dizia "Fórmula de Graham" (o erro que a skill
descreve); voltou a ser o title da página, como no site.

O que olhei nas fotos: primeira dobra e cartão da conta de todas no computador e no celular, os modos em reais do
dividend yield, o exemplo de R$ 60 mil do IR de dividendos (os feixes subiam até a linha de texto; foram encolhidos),
a fórmula presa ao lado em 1680 px (valor partido; corrigido) e o fecho.
