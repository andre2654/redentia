# Listas e rankings: o que cada página virou

## Segunda rodada (12/12): cada página com a sua abertura

O dono não quis o céu com o horizonte no topo de toda tela. O céu saiu da abertura das treze páginas
e ficou só no fecho. Cada página abre agora com uma cena tirada do próprio assunto, e nenhuma repete
a de outra. O resto da página (lista, biblioteca, fecho) não mudou.

Como está montado: `_kit/aberturas.css` e `_kit/aberturas.js`, carregados depois do kit antigo. Toda
cena responde a `trocar(itens, linha)`, a mesma conversa da serra antiga, e por isso a pílula de cada
página continua trocando a cena, o número e a lista juntos sem mudar o script da página. A troca do
HTML (palco, cena, legenda) é feita por `bin/aberturas.py` a partir do backup da primeira rodada
(guardado fora desta pasta, no rascunho da sessão). Dois tons: papel (`ab--papel`) e a noite azul da
conversa (`ab--noite`); três arranjos: no centro, de lado (`ab--lado`, `ab--inv` com a cena à
esquerda) e texto puro. No celular tudo vira uma coluna: texto, cena, pílula.

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| rankings | **Papel e número + a régua de 0 a 100.** "50/100" em tinta e, ao lado, num cartão branco, as 50 maiores notas empilhadas numa régua de 0 a 100; de 51 a 100 fica uma faixa vazia escrita "nenhuma" | a pergunta é "quem é o melhor da B3?", e a resposta que espanta é que o 1º tira só 50 de 100 |
| ranking-maiores-dividend-yield | **Gotas de luz.** Noite; cada ativo é uma gota que cai na água, do tamanho do DY; acima de 12% a luz fica quente ("pede cuidado"). De tempos em tempos uma gota cai de novo | dividendo é pagamento que pinga; o fio de 12% da página antiga virou a cor da luz |
| ranking-acoes-baratas | **Fios.** Noite; cada ação é um fio que sobe do "preço de hoje" (o chão comum) até o preço justo da fórmula; um pulso de luz sobe por eles. Graham/Bazin recolhe e refaz os fios | "barata" é a distância entre o preço e o preço justo: o fio é essa distância |
| rankings-fiis | **A noite em faixas.** As barras grossas da bandeira, com o degradê azul→sol e o tremular, viram o ranking dos 20 fundos (DY ou volume) | o ranking de FIIs é renda mês a mês; a bandeira que tremula é o motivo mais "vivo" para vinte barras |
| rankings-small-caps | **A palavra como janela.** O "184" enorme, vazado, com um ponto por empresa dentro dos algarismos; em azul as 50 menores (com nome ao passar o mouse). O corte troca o número e os pontos (47, 36) | a pergunta é "quantas são pequenas?": o número é o próprio desenho |
| setores | **A matriz.** Um ponto por ativo, em sequência por segmento, do maior para o menor; o mouse acende um segmento inteiro e o clique abre a página dele | 17 segmentos são uma composição contável; a matriz mostra o tamanho de cada um sem gráfico |
| setores-bancos | **A órbita.** Os 13 bancos em anéis (o motivo dos bancos em órbita, aqui com dado): quanto mais longe do centro, maior o DY; "Cotação" troca os anéis para reais e "Nome" põe todos num anel só, em ordem | bancos são a página dos bancos da marca; a distância do centro responde "qual paga mais" |
| fiis | **Texto puro.** O "95%" grande, a régua dos 95% pintada com a bandeira-rio (95 vão para quem tem cota, até 5 podem ficar) e, à direita, a bandeira sozinha, grande, com o degradê que corre | é página de estudo (a lei, os quatro tipos); pede leitura calma e um número só |
| acoes-que-pagam-dividendos | **O mapa.** Noite; um mosaico (treemap) das 85 ações: a área é o DY de 12 meses, o brilho é quantos meses pagaram; o filtro de meses refaz o mosaico | a pergunta é "quem paga e quanto"; o mosaico mostra as duas coisas de uma vez |
| acoes-que-pagam-dividendos-mensais | **Os anéis do ano** (nova). Cada ação é um anel de 13 traços; cada traço aceso é um mês com pagamento; um fio de luz dá a volta como um ponteiro | o assunto é a regularidade: um anel quase fechado é "paga quase todo mês" |
| dividendos-agenda | **A linha do tempo.** Seis meses numa régua, um traço por pagamento anunciado empilhado sobre o mês, e "hoje, 12" num fio quente; passar o mouse num mês troca o número do topo, clicar abre a agenda do mês | agenda é calendário: a régua mostra que dezembro concentra quase tudo |
| tesouro | **A curva** (nova). Papel; cada título no seu vencimento (2027–2084) e na taxa de hoje, uma curva por indexador; a pílula acende a curva escolhida | a pergunta do Tesouro é "quanto paga e até quando": é a curva de juros |
| tesouro-ipca-2035 | **A conversa.** Noite; um celular grande responde à pergunta da pílula ("Se eu puser R$ 1.000 no IPCA+ 2035, quanto vira até lá?") com a conta em reais de hoje e a barra do que é seu e do que é juro; trocar o valor refaz a conversa | a página é uma pergunta de uma pessoa sobre um título; a conversa é a resposta, com "é uma conta, não uma recomendação" |

Escolhas desta rodada:
- **Small caps:** só as 50 menores têm nome e valor na página; os outros 134 pontos do "184" são
  contagem, sem nome. A legenda diz isso ("em azul, as 50 menores").
- **Dividendos mensais:** a página tem só quantos meses cada ação pagou, não quais. Os traços acesos
  são contagem, não meses do calendário; a legenda não diz quais meses.
- **Agenda:** os traços são pagamentos do mês, empilhados; a posição dentro do mês não é a data. Só
  o fio "hoje" tem posição de data.
- **Tesouro:** o Tesouro Reserva 2036 não tem taxa na página e fica fora da curva (continua na
  lista). A legenda lembra que IPCA+ e Selic+ somam à inflação ou à Selic e não se comparam direto
  com o prefixado.
- **IPCA+ 2035:** a conta (`#tt-conta`) saiu da frase do topo e foi para a resposta no celular; a
  frase do topo ficou "ao ano, acima da inflação, para quem leva até 15/05/2035".
- **Bancos:** a pílula não rola mais a página até a lista; ela rearruma a órbita no lugar (e a lista
  abaixo continua sendo ordenada).
- Os scripts `bin/aberturas.py` (troca o palco a partir do backup) e o kit novo ficam nesta pasta;
  o backup das páginas da primeira rodada estava no rascunho da sessão e pode sumir.

Validação desta rodada (validar.mjs, seis tamanhos, porta 3515, uma página por vez, máquina com
carga entre 5 e 8): **as 13 páginas com 0 achados**. Todas as fotos da primeira dobra foram olhadas
nos seis tamanhos; os ajustes que saíram delas: as gotas em filas no celular (em fila única ficavam
miúdas), a régua do ranking em colunas de largura fixa, os anéis em arcos (traços alinhados viravam
raios), os meses da agenda na ordem do calendário, o celular do IPCA+ afastado do menu na tela baixa.
Também foi conferido com o mouse simulado que cada pílula troca o número e a cena, sem erro no console.
Não testado em Safari, trackpad real nem celular físico.

- Nenhum texto de busca mudou: título, H1, H2/H3, FAQ, JSON-LD e links são os mesmos da primeira
  rodada (o H1 e o número continuam os mesmos elementos).

---

## A primeira rodada (11/12)

Treze protótipos, um por pasta, servidos por `node servir.mjs 3515` de dentro desta pasta
(`http://localhost:3515/<pasta>/`). Todos usam o mesmo kit: `_kit/base.css` e `_kit/aportou.js`
(a base, a biblioteca, o céu e a bandeira de faixas copiados da calculadora de preço teto da skill;
a serra da lista, a lista viva e a escolha da pílula são desta família).

## A ideia da família

**A lista inteira é a paisagem.** No topo, o céu ao amanhecer; no horizonte, uma serra em que cada
fio é um item da lista e a altura é o número dele. O 1º fica no cume, em frente ao sol, e os outros
descem para os dois lados. O número gigante é o do 1º (ou a contagem, quando a pergunta da página é
"quantos"). Passar o mouse na serra vira um fio de luz com o nome e o valor. Embaixo, a pílula de
vidro escuro faz uma pergunta e deixa escolher (tipo de ativo, fórmula, critério, corte, mês) — e a
escolha troca a serra, o número e a lista juntos.

Logo abaixo, a lista viva num cartão branco sobre a bandeira de faixas: busca, filtros e ordem que
funcionam, cabeçalho de coluna que ordena, dez linhas à vista e "ver todas", a serrinha em cada linha.
A ordem muda só a posição na tela (`order` do CSS): o HTML, que o Google lê, continua na ordem do
ranking. Depois, a biblioteca em capítulos (índice "Nesta página", Entender, Tirar dúvidas, Ir além),
texto longo em sanfona, a conta viva ao lado de "Como é calculado", e o fecho ao entardecer.

## Página por página (uma linha por cena)

**rankings/** (`/rankings`)
- Topo: "50/100", a nota da Petrobras no Aportou Score; a serra das 50 notas; a pílula "Ordenar a B3 por [Aportou Score ▾]" abre os 29 links do seletor de produção, por grupo.
- Lista: o Aportou Score (H2 de sempre) com busca e ordem; "Ver o ranking completo".
- Os rankings: os sete temas (H2) com os cartões (H3) em fios; busca e filtro de classe (Todos, Ações, FIIs, BDRs, Renda fixa; `?classe=` funciona); tema vazio some.
- Outras listas, fecho.

**ranking-maiores-dividend-yield/** (`/ranking/[slug]`, o slug real `maiores-dividend-yield`)
- Topo: "49,4%" da Riachuelo; serra dos 50 DY com o fio pontilhado "acima de 12% pede cuidado"; pílula "Os maiores de [Todos|Ações|FIIs|BDRs]" troca os quatro conjuntos reais (`?type=` funciona).
- Lista: busca, o mesmo tipo dentro do cartão, ordem por posição, DY, preço, hoje, valor de mercado, P/L e nome; "Ver os 50"; o atalho da agenda.
- Entender: "Como o ranking é calculado" com a conta viva presa ao lado (a partir de 1500 px): escolha entre os cinco primeiros do conjunto e veja preço, proventos (DY × preço) e DY.
- Tirar dúvidas (6), Ir além (outros rankings, as 11 sanfonas de "Mais sobre este ranking" com a tabela de todas as colunas, o seletor "Mais rankings"), fecho.

**ranking-acoes-baratas/**
- Topo: "+1.235,1%" (Light, Graham); pílula "Pela fórmula de [Graham|Bazin]" troca serra, número e frase.
- Listas: o texto de abertura e o aviso educacional, e os dois topos (Graham e Bazin, H2 de sempre) lado a lado a partir de 1280 px, cada um com busca e ordem.
- Entender: "Como a conta é feita" com a conta viva do upside, para as cinco primeiras de cada fórmula (preço justo, preço de hoje, upside). Perguntas, as listas, outros rankings, as tabelas completas em sanfona.

**rankings-fiis/**
- Topo: "33,67%" (Hectare Ci); pílula "Os FIIs por [Dividend yield|Volume do pregão]".
- Listas: as duas (H2 com a data do pregão), lado a lado. Entender com a conta do DY de cada fundo. Perguntas, outros rankings, sanfonas com as tabelas e os atalhos.

**rankings-small-caps/**
- Topo: "184" ações abaixo de R$ 2 bilhões; a menor fica no vale, em frente ao sol; pílula "As menores da B3 [Todas|Até R$ 100 mi|Até R$ 50 mi]" filtra a lista e a serra, e o número vira a contagem do corte.
- Lista com o mesmo corte dentro do cartão. Entender com o 1º de hoje. Perguntas, outros rankings, a tabela completa em sanfona.

**setores/** (`/setores`)
- Topo: "17" segmentos; a serra pelo número de ativos; pílula "Ver o segmento de [▾]" com os 17 links.
- Lista: cada segmento (H2 de sempre) com a barra da contagem; filtro por setor amplo, busca, ordem por número de ativos ou nome.
- Cadastro: "Cada ativo tem a própria página", um botão e um link. Fecho.

**setores-bancos/** (`/setores/[slug]`, o slug real `bancos`)
- Topo: "13" bancos e o maior DY com a data da leitura; pílula "Os bancos por [DY 12 meses|Cotação|Nome]" ordena a lista.
- Lista: "Ativos do segmento" com DY, cotação (com o pregão), as três páginas de cada código, busca. Cadastro com o setor amplo e "Abra a página de cada código". Fecho.

**fiis/** (`/fiis`, página de estudo)
- Topo: "95%", o mínimo do lucro que a Lei 8.668/1993 manda distribuir; a serra dos doze fundos com DY publicado; a pílula "Quatro tipos" leva a cada tipo e o abre.
- Entender: o que é, os quatro tipos em sanfona (H3 de sempre), o rendimento, a isenção de IR.
- Os fundos: os doze, lista viva com busca e ordem, num painel com a bandeira. Contas e leituras, perguntas, fecho.

**acoes-que-pagam-dividendos/**
- Topo: "85" ações; pílula "Pagaram em [Todos os meses|10 ou mais|6 a 9|Até 5]": o número vira a contagem do filtro e a serra mostra só as escolhidas.
- Lista: os três filtros de produção (meses, faixa de DY, setor) e a busca, ordem por posição, DY, meses, último pagamento e nome; os doze tracinhos dos meses com pagamento; "Ver as 85 ações".
- Entender: o cálculo do DY de 12 meses com a linha escolhida ao lado; pagamentos em muitos meses. Perguntas, fecho.

**acoes-que-pagam-dividendos-mensais/**
- Topo: "10" ações com pagamento em 10 meses ou mais; pílula "Pagamento em [10 meses ou mais|6 a 9 meses]"; a altura da serra é o número de meses.
- Listas: as duas seções (H2 de sempre), uma depois da outra, com busca e ordem. Calendário complementar, perguntas, fecho.

**dividendos-agenda/** (`/dividendos/agenda`)
- Topo: "460" pagamentos em dezembro de 2026; a serra dos seis meses; a pílula "A agenda de [Dezembro 2026 ▾]" abre os meses, e passar o mouse num mês troca o número do topo.
- Lista: este mês e o próximo, e os seis meses (H3) com a barra de pagamentos, ordem por data ou por número.
- Dúvidas (H3 de sempre), veja também, "Sobre esta agenda" em sanfona, a fonte. Fecho.

**tesouro/** (`/tesouro`)
- Topo: "59" títulos à venda; pílula "Os títulos [Todos|IPCA+|Prefixado|Selic|IGP-M]": com um indexador, o número vira a maior taxa dele e a frase diz de qual título.
- Lista: os 59, filtro de indexador, busca (nome ou ano), ordem por vencimento, taxa, preço e nome; "Ver os 59 títulos".
- Entender (a resposta e "Como ler as taxas"), Ir além (ferramentas e o convite "Acompanhe a renda fixa na sua carteira"), fecho.

**tesouro-ipca-2035/** (`/tesouro/[slug]`, o slug real `tesouro-ipca-2035`)
- Topo: "IPCA + 7,48%" ao ano; a serra sobe de hoje até 15/05/2035 pelo juro real da taxa de hoje (cada fio é um ano); pílula "Quanto vira, até 2035, [R$ 1.000|R$ 10.000|R$ 100.000]" faz a conta em reais de hoje, antes do IR, "uma conta, não uma recomendação".
- Preços de hoje (compra, venda, indexador, vencimento) e o histórico com Preço/Taxa e os cinco períodos funcionando.
- Como ler este título (três H3 em sanfona), continue a análise, perguntas e o convite. Fecho.

## O que foi verificado

- **Texto de busca copiado por script** do HTML de produção (aportou.com.br, lido em 11/12/2026,
  uma página por vez, com 2 s entre pedidos; o ranking de DY também com `?type=acoes|fiis|bdrs`).
  `bin/conferir.py` compara cada protótipo com a produção: `title`, descrição, canônico, todos os
  JSON-LD (iguais, byte a byte), a sequência inteira de H1, H2 e H3 dentro do `main` e os links
  internos. As treze páginas saem OK: nenhum título a mais, a menos ou fora de ordem, nenhum link
  interno perdido.
- Os números são os de produção naquele dia (rankings, cotações, DY, agenda, taxas do Tesouro).
- Validador da skill nos seis tamanhos: ver o resultado abaixo.

## Escolhas que ficam escritas

- **A serrinha de cada linha é ilustração** (o passeio de semente fixa da calculadora), e o pé de
  cada lista diz isso. No site, ela deve vir do histórico real do ativo. Nas listas que não são de
  ativos (segmentos, meses da agenda), a linha leva uma barra com a contagem real no lugar.
- **O histórico do IPCA+ 2035 é ilustração**: em produção ele estava "indisponível agora". O cartão
  diz isso junto do desenho. A serra do topo dessa página não é ilustração: é a conta do juro real.
- **Os conjuntos de tipo do ranking de DY** (Ações, FIIs, BDRs) vão num JSON na página e trocam a
  lista sem recarregar; no HTML fica só o conjunto "Todos", como em produção.
- A newsletter "O mercado da semana, num e-mail só." é do layout do site (fora do `main`) e não
  entrou; a página termina no fecho, como pede a identidade.
- Os botões "Criar conta grátis" de produção viraram "Criar conta" (regra de texto da skill).
- O título do fecho é um parágrafo, não um H2, para não somar título de busca.

## Decisões que são do dono

- **Texto de busca que esbarra numa regra da skill** (ficou como está): o ranking de DY tem textos
  com recomendação implícita ("Melhores Ações Pagadoras de Dividendos em 2026", a lista "mais
  consistentes" com tickers, "Estratégia de Renda Passiva"), o que conflita com "Não é recomendação"
  das outras páginas; o título "Maiores Dividend Yields da Bolsa 2026" e descrições com "Atualizado
  diário" seguem o padrão antigo.
- Se a serra do topo deve existir em todas as páginas de lista ou só nas de ranking (nas de estudo,
  como `/fiis`, ela é a dos doze fundos).
- O aviso regulatório ("A Aportou não é corretora…") não está nos protótipos; onde ele mora no site.
- Não testado em Safari, trackpad real nem celular físico.

## Resultado da última validação

`bin/conferir.py` (texto de busca contra produção): as 13 páginas OK.

Validador da skill (`scripts/validar.mjs`, seis tamanhos, porta 3515), última rodada completa de cada página:

| Página | Achados |
|---|---|
| rankings | 0 |
| ranking-acoes-baratas | 0 |
| rankings-fiis | 0 |
| rankings-small-caps | 0 |
| acoes-que-pagam-dividendos | 0 |
| tesouro | 0 |
| tesouro-ipca-2035 | 0 |
| setores | 0 |
| dividendos-agenda | 0 |
| fiis | 0 (antes de dois ajustes de CSS, o do menu da pílula e o do celular deitado) |
| acoes-que-pagam-dividendos-mensais | 0 (mesma ressalva) |
| ranking-maiores-dividend-yield | 1: o link "Como funciona" do fecho sem efeito ao passar o mouse. Corrigido no CSS; a nova rodada estourou o tempo |
| setores-bancos | 4: o link do setor amplo (alvo de toque e efeito ao passar o mouse) e o do fecho. Corrigidos no CSS; a nova rodada não terminou |

As últimas rodadas foram interrompidas pela carga da máquina (load average entre 40 e 90, com outros
agentes rodando): páginas davam timeout ao carregar. Por isso as pastas `validacao/` de fiis, setores,
setores-bancos e acoes-que-pagam-dividendos-mensais podem estar incompletas. Rode de novo com
`bin/validar-todas.sh` quando a máquina estiver livre.

Alarmes falsos que o validador acusou e que foram tratados no CSS, não ignorados:
- O conteúdo de um `<details>` fechado continua com caixa no Chromium e era contado como "texto
  sobre texto". Agora fica com `display: none` quando a sanfona está fechada.
- Com três validadores rodando ao mesmo tempo, efeitos de hover com transição não chegavam a
  mudar dentro da janela de medida. Por isso todo link e botão também muda a cor na hora.
