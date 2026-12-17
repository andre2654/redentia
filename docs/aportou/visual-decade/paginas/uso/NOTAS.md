# Telas de uso com a conversa (pasta `uso`, porta 3518)

Cinco protótipos na identidade nova, todos partindo da carteira da skill: a conversa é a noite azul de
ponta a ponta (radial azul → quase preto, com grão e a bandeira de faixas em branco por trás); o que a
Aportou diz é texto solto, a abertura em serifa grande, e só a pergunta da pessoa vira balão branco.
Sugestões são linhas com seta. Sem cartão de contexto, sem etiqueta: a seção que a conversa está vendo
ganha a bandeira-rio antes do título. Acima de 1100 px a conversa mora na lateral, colada no topo, no pé
e na borda; abaixo disso vira a doca branca no pé, que abre por cima.

A carteira é sempre a mesma da skill: R$ 163.480,52 em Nubank, Inter, BTG e Rico, os oito ativos, os
proventos (R$ 254,70 a cair em dezembro, R$ 3.172,70 no ano), a Vale em 12% etc. As respostas da
conversa são prontas e respondem de verdade às perguntas sugeridas; o que se escreve perto delas cai
na pergunta conhecida mais parecida; fora disso, a conversa diz que no protótipo só responde às
sugeridas.

## Como montar e ver

- Fontes em `_fontes/`: `comum.css`, `comum_ini.js`, `comum_fim.js` (a conversa, a lateral, a doca, a
  carteira de exemplo e as respostas comuns) e `<pagina>.html/.css/.js` de cada tela.
- `python3 _fontes/montar.py` lê a home da skill (estilo, céu, bandeira de faixas, logo) e escreve
  `<pagina>/index.html`. Edite as fontes, não o `index.html`.
- `node servir.mjs 3518` serve a pasta (`/conversa/`, `/avisos/`, `/busca/`, `/simulacao/`, `/graficos/`).
- Logos dos bancos em `comum/logos/` (cópia da skill).

## O que cada página virou (uma linha por cena)

### conversa
- Tela cheia na noite da conversa, presa à janela: à esquerda as conversas de antes (fios; a atual leva a
  bandeira-rio), no meio a coluna de leitura de 720 px, embaixo o campo grande e "Continuar no WhatsApp".
- Abre com o dia da carteira em serifa grande ("Bom dia. Nada pediu a sua atenção hoje.") e quatro
  perguntas com o número que as motiva à direita ("+R$ 412,30 hoje").
- Cada resposta traz a peça viva que cabe (fios com barra da contribuição de cada ativo, a barra
  carteira × CDI, a serrinha do ano) e, depois dela, três perguntas que vêm em seguida.
- As conversas de antes reabrem o fio delas (CDB do Inter, Vale × BOVA11, proventos de novembro). Abaixo
  de 1000 px a lista vira gaveta pelo botão do canto. `?q=` pergunta direto.

### avisos
- Papel: "Seus avisos" grande e, ao lado, a conta das próximas três semanas ("o WhatsApp toca em 18 dias e
  chegam 9 e-mails"). Os quatro avisos em fios, cada um com a sua linha do tempo (de hoje a 2 de janeiro,
  um ponto por dia em que ele chega: cheio é WhatsApp, anel é e-mail) e os dois interruptores; mudar um
  interruptor redesenha os pontos e a conta. O Salvar vira "Pronto, seus avisos estão salvos."
- Apontar (ou focar) um aviso mostra, na conversa ao lado, o aviso chegando como chega: hora e canal em
  mono, o texto com os números da carteira. Mudar o canal muda a prévia.
- "O que chegou nos últimos dias": os cinco últimos avisos (datas coerentes com sexta, 11/12/2026);
  tocar num deles o reabre na conversa.

### busca
- Papel: "Buscar", a chamada de sempre e o campo branco grande (⌘K e "/" focam, ↑↓ andam, Enter abre ou
  pergunta, Esc limpa); embaixo, a matriz do índice (um ladrilho por ativo, título do Tesouro, calculadora e
  página; os da carteira com o ponto azul). Ao digitar, a matriz vira uma fileira só com o que casa, acesa,
  e o resultado sobe em papel logo embaixo.
- Vazio: buscas recentes, a sua carteira (com a serrinha), calculadoras e perguntas prontas.
- Digitando: ativos (prefixo de código ou nome), Tesouro, calculadoras e páginas (o índice do site,
  copiado), e "Perguntar à Aportou" com a bandeira-rio; à direita a prévia do ativo marcado (na carteira:
  valor, peso, serra; fora: quanto ele pesaria com R$ 5.000,00).
- Pergunta (termina em "?" ou começa com quanto/qual/por que…): vai para a conversa ao lado e é
  respondida lá. Ativo marcado vira o assunto da conversa, com perguntas sobre ele.

### simulacao
- A pergunta é a tela: "E se em [2027] o dólar for a [R$ 6,50], a Selic a [15%] e a bolsa [cair 20%]?",
  com as escolhas dentro da frase (selects do tamanho da palavra), sobre a noite lisa (sem as faixas).
- O leque dos 2.000 caminhos (mês a mês, dez anos, semente fixa) sai do ponto de hoje; rodar faz a luz
  explodir no ponto e os caminhos se abrirem, com o contador e os três valores (otimista, do meio,
  pessimista) subindo. O fio quente marca o choque; o tracejado apagado é o caminho do meio sem o choque.
- "O choque, ativo por ativo": cada ativo com a barra divergente (perde à esquerda, em tom quente).
- "Como a conta é feita" em sanfona; fecho no céu ao entardecer.
- A conversa responde com o cenário que está na frase, e duas perguntas mudam a frase e rodam de novo
  ("E se a Selic for a 17%?", "E se a bolsa só cair 10%?").

### graficos (página de busca, indexável)
- Abertura em papel: trilha, H1 "Números para citar.", a linha e o aviso de sempre, e o índice dos três
  gráficos como três números grandes em tinta (12,66%, 41, 13,42%), cada um com o gráfico em miniatura.
- Cada gráfico uma tela: H2 e linha de sempre, painel com a bandeira de faixas e barras grossas (crescem
  ao chegar; a luz passa na barra apontada), fonte, nota, data, aviso, o código para incorporar (copia de
  verdade) e "Baixar PNG" (no protótipo o PNG é desenhado na hora, 1200 de largura).
- Tocar numa barra pergunta sobre ela na conversa e a conta sai com o número da barra (quanto R$ 10 mil
  rendem naquela faixa de IR, quantos pagamentos caem naquele dia e se algum é seu, quanto um FII pagou).
- Fecho no céu com "Conectar minha carteira".

## Aberturas (segunda rodada, 12/12)

O céu com o horizonte não abria nenhuma destas cinco telas (ele só está nos fechos da simulação e dos
gráficos, que ficam). O problema era outro: quatro das cinco abriam na mesma noite com as barras da
bandeira de faixas, que é também o topo da carteira. Agora cada uma tem a sua cena:

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| conversa | **A conversa** (a noite da lateral, em tela cheia, com as faixas finas da lateral; antes eram grossas como as da carteira) | a página é a conversa: abre com o dia da carteira dito em serifa e quatro perguntas com o número que as motiva |
| avisos | **A linha do tempo** (papel; cada aviso com os seus próximos 23 dias, um ponto por chegada, e a conta "o WhatsApp toca em 18 dias") | a pergunta da tela é "quando e por onde isto vai me chamar?": a linha mostra o ritmo de cada aviso e muda na hora com o interruptor. Apontar um dia acende a coluna (a luz) e mostra na conversa o que aquele aviso diz naquele dia |
| busca | **A matriz** (papel; 54 ladrilhos, um por lugar do índice) | buscar é escolher num índice: a matriz mostra tudo o que dá para achar antes de digitar, e digitar acende o que casa. Apontar um ladrilho diz o nome e, se for da carteira, quanto você tem |
| simulacao | **O leque** (a noite lisa, sem faixas; os 2.000 caminhos são o único desenho) | a página é o futuro: a pergunta em frase e o leque saindo do ponto de hoje |
| graficos | **Papel e número** (os três números principais grandes em tinta, com o gráfico de cada um em miniatura) | a página existe para ser citada: o número que alguém vai citar aparece primeiro, do tamanho de manchete |

Nenhuma repete outra nem o topo da carteira (noite com o gráfico em barras). Os números da linha do tempo
saem da carteira de exemplo: bom dia nos dias úteis sem 25/12 e 1/1, os três proventos já anunciados
(12, 13 e 15 de dezembro), a semana aos sábados, o mês nos dias 1 e 2. Para os dias que ainda não
chegaram, a prévia na conversa diz o que o aviso traz, sem inventar número. O texto de busca da
/graficos não mudou (o índice não é texto de busca; a conferência de H1 e H2 segue igual).

## Texto de busca da /graficos

Copiado por script (`_fontes/graficos_seo.py`) de `origin/redentia-v2`: title e description
(`GRAFICOS_TITULO`, `GRAFICOS_DESCRICAO`), H1 e lead (`pages/graficos.vue`), trilha, os três H2 e as linhas
(`utils/graficos.ts`), o rótulo do código, "Baixar PNG" e "Copiar código" (`GraficoPainel.vue`), e o
JSON-LD (três `Dataset`, `BreadcrumbList` e `WebPage`, na forma de `datasetsJsonLd` e `usePageSeo`).
Conferido: 1 H1 e 3 H2, na ordem da página atual (o título do fecho é parágrafo, para não somar H2).
Os NÚMEROS são de exemplo (CDI 14,90% em 10/12/2026, a semana de proventos, os oito FIIs e seus DY) e as
frases que dependem deles (descrição de cada Dataset, nota do CDI) foram remontadas com a mesma forma das
funções do site; no ar, saem do Banco Central e da B3. A altura no código de incorporar é estimada
(o site calcula pelo SVG). Nenhum texto de busca fere regra da skill.

As telas logadas mantêm title e description do `usePageSeo` atual (noindex).

## O que foi verificado

- `validar.mjs` nas cinco páginas, nos seis tamanhos (porta 3518). Na primeira rodada apareceram estes
  problemas, todos corrigidos: link da tela atual no menu sem efeito ao passar o mouse; Salvar
  desabilitado (agora fica sempre ligado, como no site); frases de "o que chegou" cortadas com
  reticências; pergunta pronta longa cortada na busca; texto das sanfonas fechadas medido por cima do
  texto vizinho (agora `display: none`); a nota e o aviso do pé dos gráficos encavalados; o contraste
  do "Ilustração" nos painéis; o tamanho do toque no "Início" da trilha. **Última rodada: 0 achados nas cinco páginas** (conversa,
  avisos, busca, simulacao, graficos), em 390×844, 768×1024, 1180×700, 1440×900, 1920×1080 e 844×390.
- As fotos do relatório, olhadas uma a uma no computador, no tablet e no celular. Também foram
  corrigidas: a seta invisível no botão da busca, as escolhas da frase da simulação com sobra de espaço
  (agora ficam do tamanho da palavra), o rótulo do choque por cima de "hoje" no eixo, a legenda da
  simulação por baixo da doca, o número do índice dos gráficos invadindo a coluna vizinha.
- Usada por script: todas as perguntas sugeridas de cada tela respondem com o número certo (nenhuma cai
  na resposta "só respondo às sugeridas"), as conversas de antes reabrem, a pergunta digitada na busca
  é respondida na lateral, as barras dos gráficos perguntam sobre si, copiar o código e baixar o PNG
  funcionam, os interruptores dos avisos mudam a prévia. Nenhum erro de console.
- Não testado em trackpad real, Safari nem celular físico.

## O que ficou abaixo do resto

- A simulação usa um modelo de ilustração (média 5,5% ao ano, oscilação 10,5%, sensibilidades a dólar e
  Selic escritas à mão). No site, o motor é o `/simulations/run`; a tela precisa trocar a conta, não o
  desenho. O petróleo ficou fora da frase.
- A busca tem um índice local curto (33 ativos e o Tesouro) e prévia sem preço: não inventei cotação.
  A serrinha só aparece nos ativos da carteira (marcada como ilustração).
- A /graficos no celular deitado (844×390) abre com o índice abaixo da dobra.
- Os estados de erro dos avisos (link vencido, sem sessão, falha) não foram desenhados.

## Decisões que são do dono

- **A busca responde dentro da tela.** No protótipo a pergunta da busca vai para a conversa ao lado e é
  respondida ali. O código atual diz que responder sem o painel e responder ao visitante são decisões em
  aberto.
- **Conversa na /graficos**, que é pública e indexável: a lateral fala da "sua carteira" quando uma barra
  toca um ativo seu. Para o visitante, decidir o que a conversa responde e se aparece.
- **"O que chegou nos últimos dias"** nos avisos é novo (a tela atual só escolhe canais). E duas falas
  da conversa dos avisos descrevem comportamento que precisa ser confirmado: o aviso fora dos quatro
  (quando um ativo passa da linha de 10%).
- **Nome da pessoa** ("André, escolha…") e a saudação usam o primeiro nome, como a tela atual.
- O aviso regulatório saiu destes protótipos, como nos da skill; no site ele é obrigatório.
- Os números da /graficos são de exemplo e estão marcados assim; no ar, saem do Banco Central e da B3.
