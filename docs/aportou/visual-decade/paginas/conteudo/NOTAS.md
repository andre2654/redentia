# Conteúdo editorial: guias, glossário, notícias, teses, JCP e metodologia

Nove protótipos na identidade da Aportou, servidos por `node servir.mjs 3516` de dentro desta pasta
(`http://localhost:3516/<pagina>/`).

## Como as páginas são feitas

- `_base/base.css` e `_base/base.js`: o que a família divide. As aberturas próprias (`.ad-ab`, em
  papel, e `.ad-ab--noite`, a noite azul da conversa) com a busca e a escolha em papel; o céu, o grão, o menu, a pílula de
  vidro, a coluna de leitura com o sumário que acompanha (a bandeira-rio entra ao lado da seção que
  está sendo lida), a lista de fios, a sanfona, a serra e a serrinha, o convite no meio da página, o
  fecho ao entardecer e o bloco do passar do mouse. Copiado das páginas de referência da skill.
- `_fonte/montar.mjs` monta as nove páginas (`node ../paginas/conteudo/_fonte/montar.mjs` de dentro de
  `_design-aportou/tools`). Cada página tem o seu módulo em `_fonte/paginas/`. **Edite o módulo e rode
  o montador; não edite os `index.html`.**
- O texto de busca é copiado por script, não redigitado: o `<head>` (title, description, canonical, og,
  JSON-LD) vem do HTML que o servidor do site entrega (`_fonte/vivo/*.html`, baixado de aportou.com.br em
  11/12/2026, sem script, como o Google lê); o texto dos guias, do glossário e do JCP vem do conteúdo
  tipado do repositório (`app/content`, despejado em `_fonte/dados/*.json`). O montador confere, a cada
  rodada, o title e a lista ordenada de H1–H4 contra a página atual: as nove saem iguais (23, 1, 1, 3,
  1, 2, 26, 15 e 32 títulos).
- Dados de mercado são reais e datados, da mesma fonte que a página usa: as 24 notícias de 11/12
  (`/research/news`), as dez teses e as séries de desempenho (`/theses`, `/theses/{slug}/performance`),
  os avisos de JCP (`/api/jcp` do site) e o bloco de PETR4 do guia (o que o servidor renderizou). Número
  de exemplo está marcado como ilustração em mono.

## As aberturas (segunda rodada, 12/12): por que cada uma nasce do assunto

O dono pediu que o céu com o horizonte saísse do topo de cada página ("assim acaba perdendo
criatividade"). Ele ficou só no fecho. As nove abrem com cenas diferentes; nenhuma se repete.

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| guias | A estante (nova, papel): 21 lombadas | É uma biblioteca: o que a pessoa procura é um livro na prateleira. A altura de cada lombada é o tempo de leitura, e a busca acende os que respondem. |
| guia-como-calcular-preco-teto | Papel e número | O guia ensina uma conta; a abertura mostra a conta pronta (o teto grande) e deixa trocar a régua, com as cinco no mesmo fio e a cotação marcada. |
| glossario | Texto puro | Um dicionário se acha pela letra: o alfabeto é o índice, em serifa grande, com quantas palavras cada letra guarda. |
| glossario-dividend-yield | A palavra como janela | O verbete é uma sigla; por dentro de "DY" aparece o que ela mede (o preço e o DY andando ao contrário). |
| noticias | A linha do tempo | Notícia é hora: a manhã do pregão numa régua, cada manchete no minuto em que saiu. |
| teses | Os fios (papel) | Dez ideias lançadas do mesmo ponto que foram se abrindo: um fio por tese, base 100 no lançamento. |
| tese-viver-de-dividendos | A noite em faixas | Uma tese é acompanhada mês a mês como a carteira: as barras grossas da conversa viram o desempenho mensal, a branca é hoje. |
| jcp | Gotas de luz (noite) | O JCP é um pagamento que perde 17,5% no caminho: R$ 1.000 caem em gotas e 7 de 40 ficam na fonte. |
| metodologia | A órbita (papel) | A página responde "de onde vem cada número": as seis fontes oficiais girando em volta da Aportou. |

## O que cada página virou (uma linha por cena)

### guias/ (`/guias`)
- Abertura, a estante (papel): "Guias para investir melhor." e a busca ("O que você quer
  entender?") em cima; embaixo, os 21 guias como lombadas numa prateleira, por tema, cada uma da
  altura do tempo de leitura. O mais novo (preço teto) vem aceso pela bandeira-rio e dito acima; o
  mouse tira outro da prateleira (sobe, acende, os outros recuam) e diz tema, minutos e título; o
  clique abre o guia. A busca acende na hora as lombadas que respondem e apaga as outras.
- O mais novo: o guia de preço teto como capa (cartão branco, o começo do sumário, "Ler o guia").
- A estante (painel): os 21 guias em sete temas; o nome do tema fica preso ao lado e ganha a
  bandeira-rio quando é o que está sendo lido. Busca vazia diz "Nenhum guia com essa palavra".
- Fecho ao entardecer.

### guia-como-calcular-preco-teto/ (`/guias/como-calcular-preco-teto`)
- Abertura, papel e número: o título e o dek à esquerda; à direita, o cartão branco "Até quanto
  pagar pela ação do exemplo?" com as cinco réguas para escolher (Bazin, Graham, P/L, VPA,
  Projetivo), a conta escrita, o teto em número gigante (R$ 45,00 pelo Bazin) e as cinco num fio com
  a cotação de R$ 36 marcada. "Trocar os números" desce para a conta aberta.
- A leitura: sumário preso à esquerda em quatro capítulos (Entender, As cinco réguas, Na prática,
  Dúvidas), coluna de 700px em 18px; no celular o sumário vira sanfona fechada antes do texto.
- Peça viva: "A conta, aberta", no exemplo numérico — seis campos e as cinco réguas na mesma escala
  com a marca da cotação. Trocar um número também muda o cartão da abertura.
- PETR4 com os números publicados (pregão de 11/12), no cartão branco; a lista de erros com a
  bandeirinha no lugar do visto; o convite escuro "Calcule o preço teto de um papel"; perguntas em
  sanfona; "Continue lendo." em fios.

### glossario/ (`/glossario`)
- Abertura, texto puro: o título, a linha de apoio e a busca à esquerda; à direita, o alfabeto
  inteiro em serifa grande, numa grade de fios, com quantas palavras cada letra guarda (as letras
  vazias apagadas). A letra apontada fica azul, ganha a bandeira-rio e diz as palavras dela embaixo;
  o clique desce até ela. A busca apaga também aqui as letras sem resultado.
- O alfabeto preso ao lado numa grade de letras em serifa (no celular, faixa que rola de lado e
  acompanha); a letra que está sendo lida ganha a bandeira-rio. Os 84 termos em fios, por letra.
- A busca filtra termo e definição e apaga as letras sem resultado; as frases de contagem e de
  vazio são as da página atual.

### glossario-dividend-yield/ (`/glossario/dividend-yield`)
- Abertura, a palavra como janela: "DY" enorme em papel; por dentro das letras, a noite azul com o
  preço de um papel de exemplo (a serra) e o DY (o fio quente) andando ao contrário; fora delas o
  mesmo dado mal se vê. O mouse desce um fio de luz pelas letras e diz preço e DY daquele ponto. Ao
  lado, o título, a definição e a conta "R$ 3,20 ÷ R$ 40,00 = 8,0%" (ilustração), que acompanha a
  conta do verbete.
- O verbete na coluna; ao lado (computador), os termos relacionados e o atalho escuro "Na
  plataforma". A ressalva ganha um fio com o degradê da bandeira-rio.
- Peça viva: a conta do exemplo (proventos editáveis, preço numa régua de arrastar, o DY grande e a
  curva DY × preço com o ponto).
- Perguntas em sanfona, anterior e próximo, "Ver todos os termos".

### noticias/ (`/noticias`)
- Abertura, a linha do tempo: o título e os filtros em cima; embaixo, a manhã de 11/12 numa régua
  das 7h às 13h, cada notícia uma marca na hora em que saiu (cheia se cita ação, vazada se é
  macro), a mais nova acesa; uma luz corre pela régua até agora. A marca apontada diz hora, veículo,
  tickers e manchete; o clique (ou "Ler a leitura da IA") desce até a notícia e abre a leva se ela
  estiver escondida. Os filtros apagam as marcas de fora.
- O relógio preso ao lado mostra a hora e o veículo da notícia que está sendo lida.
- A primeira notícia em destaque; cada leitura vem com a bandeirinha da Aportou, como na conversa;
  os tickers com a seta da direção. "Carregar mais notícias" abre de oito em oito (24 da leva).
- "Sua carteira" mostra o vazio com "Conectar minha carteira"; aviso de que a leitura não é
  recomendação.

### teses/ (`/teses`)
- Abertura, os fios (papel): o título, a linha e as duas escolhas (tipo e ordem) à esquerda; à
  direita, um fio fino de tinta por tese, todos saindo do mesmo ponto (o lançamento, base 100) e se
  abrindo até hoje, com os dados reais. A de maior convicção vem em tinta, com uma luz correndo, e
  diz tema, tipo, convicção, nome e retorno; o mouse escolhe o fio mais perto; o clique abre a tese.
  O filtro de tipo apaga os fios de fora.
- A estante: cada tese numa linha com tema, nome em serifa, frase, ativos, a serrinha real, o quanto
  andou e a barra de convicção; o resto recua quando uma é apontada.
- Perguntas no painel, fecho.

### tese-viver-de-dividendos/ (`/tese/viver-de-dividendos`)
- Abertura, a noite em faixas: a noite azul da conversa; selos, título, linha, "Acompanhar esta
  tese" e "O que mudou" à esquerda, "+45,8%" gigante à direita (IBOV +38,1% no mesmo período); e
  as barras grossas da bandeira viram o desempenho da cesta mês a mês (24 pontos reais), crescendo
  do pé, a luz passando, a última em branco é hoje. O mouse numa barra troca o número grande pelo
  daquele mês.
- Os números (Tese +45,8%, IBOV +38,1%, lançada em jan 2025, 18 fontes) em serifa.
- A ideia: a frase da tese em serifa com o trecho marcado sublinhado pelo degradê; os três
  vereditos lado a lado.
- Os ativos (painel): Taesa e BB Seguridade abrem, com o estudo do dia, o porquê, o gatilho e as
  revisões (as 33 anteriores em sanfona); os outros três aparecem fechados e o convite fecha a lista.
- O que mudou: o diário num fio vertical, o estudo mais novo marcado pela bandeira-rio.
- O que pode dar errado: "A Aportou vigia por você" no cartão escuro com o avatar; o risco central
  ao lado. Fecho: "Acompanhe esta tese." ao entardecer.

### jcp/ (`/jcp`)
- Abertura, gotas de luz (noite): o H1 pequeno, "17,5%" gigante e a legenda; embaixo, R$ 1.000 de
  JCP caem em 40 gotas de R$ 25: 33 chegam na água ("R$ 825 chegam na sua conta"), 7 ficam presas no
  fio quente da fonte ("R$ 175 ficam na fonte"). Marcado como ilustração.
- A leitura em capítulos com o sumário; o lead em serifa.
- Peça viva 1: a conta de um mês — o mesmo valor como dividendo e como JCP, pela regra que o texto
  cita (dividendo só retém 10% acima de R$ 50 mil no mês da mesma empresa; JCP retém 17,5%).
- Peça viva 2: as datas de um aviso real da B3 (Metal Leve, LEVE3: data com 13 nov, data ex 16 nov,
  pagamento 18 dez 2026).
- Os 12 avisos de JCP com data em fios (oito à vista), perguntas, "Continue a leitura." com os H3.

### metodologia/ (`/metodologia`)
- Abertura, a órbita (papel): a data da revisão e o título no centro; embaixo, a bandeira-rio da
  Aportou no meio e as seis fontes oficiais girando em volta numa elipse de tinta fina (o desenho
  dos bancos da home, aqui com os nomes; o nome vira para dentro do lado direito); "6 fontes
  oficiais por trás de cada número" e o botão "Ver de onde vem cada número".
- O documento na coluna, com o sumário dos sete capítulos; o parágrafo de abertura em serifa; a
  tabela de atualização em fios (no celular, cada linha vira um bloco).

## Verificado

`validar.mjs` da skill, na porta 3516, uma página por vez (a máquina estava com carga 6 a 8). Depois
das aberturas novas (12/12), `validacao/` traz a rodada completa nos seis tamanhos, refeita depois
dos últimos ajustes. `validacao-final/` é da primeira rodada, ainda com o céu no topo: ficou
desatualizada e pode ser apagada.

| Página | Achados (última rodada, seis tamanhos) | O que sobra |
|---|---|---|
| guias | 0 | |
| glossario | 0 | |
| glossario-dividend-yield | 0 | |
| guia-como-calcular-preco-teto | 0 | |
| noticias | 0 | |
| teses | 0 | |
| jcp | 0 | |
| metodologia | 6 (1 por tamanho) | "gratuito" no texto de busca da fonte B3 ("feed gratuito"): já registrado, decisão do dono |
| tese-viver-de-dividendos | 18 (3 por tamanho) | "cobrança" ("cobrança de IOF") no texto real dos estudos de 11/12 vindo da API: já registrado, é fato de mercado, não pagamento |

- Aberturas, olhadas foto por foto nos seis tamanhos. Corrigido no caminho: o cartão do guia sem
  respiro (a base zerava o `padding` de `figure`); o número da conta grudado no topo deitado; a
  legenda do glossário dizendo "passe o mouse" no tablet (some em tela de toque); o rótulo de
  contagem encostado na grade; a abertura do JCP passando da altura da tela; as lombadas dos guias
  sem separação de tema no tablet; a órbita da metodologia escondida no celular deitado (uma regra
  antiga da base apagava `.mt-orbita`); os nomes da órbita saindo da tela no celular (agora o nome
  vira para dentro do lado direito). No celular deitado (844×390), guias, glossário, verbete, guia,
  notícias, teses e tese passam a abrir em duas colunas, para o número ou a escolha caber sem rolar.
- Achado fora da abertura e corrigido na base: no JCP (celular), a lista de avisos e dois links
  longos de lei não quebravam linha (`.ad-prosa a { white-space: nowrap }` valia para eles) e a
  página rolava de lado. Agora a linha de uma lista de fios e o link para fora quebram como texto.
- O que se usa nas aberturas (conferido com o Playwright, mouse de verdade): a busca dos guias acende
  as lombadas e conta ("2 guias respondem"); a letra do glossário diz as palavras e a busca apaga as
  letras vazias; as cinco réguas do guia trocam conta, número e margem, e mexer na conta aberta muda
  o cartão do topo; o fio do DY diz preço e DY do ponto; a marca da régua das notícias diz a manchete,
  o filtro apaga as de fora e o clique desce até a notícia (abrindo a leva se preciso); o filtro das
  teses troca o fio aceso; a barra da tese troca o número grande pelo do mês. Nenhum erro de console.
- Alarme intermitente: em rodadas com a máquina carregada (vários validadores de outras pastas ao mesmo
  tempo), um link do menu às vezes aparecia "sem efeito ao passar o mouse". Conferi com o Playwright,
  passando o mouse de verdade: a cor muda (cinza → tinta) e o fio azul→sol se desenha. Nas rodadas
  finais o alarme não voltou.
- O montador confere o title e os H1–H4 contra a página atual a cada rodada: os nove batem (23, 1, 1,
  3, 1, 2, 26, 15 e 32 títulos), também depois das aberturas novas.
- Da primeira rodada (com o céu), corrigido no caminho: texto do topo descendo até o sol nas aberturas curtas, pílula no meio do
  quadro no celular, etiquetas da serra encostando na pílula, sanfonas fechadas ocupando lugar, valor
  em reais partido em duas linhas (agora `R$&nbsp;`), espaçamento de listas zerado pela base, alvos de
  toque do menu no celular.
- O que se usa: a busca dos guias e do glossário filtra e conta; os filtros e a ordem das teses
  reordenam; os filtros das notícias e o "Carregar mais" funcionam; as contas do guia, do DY e do JCP
  calculam; as sanfonas abrem uma de cada vez; o sumário marca a seção lida.

## Decisões que são do dono

- **As aberturas novas são propostas, uma por página, para o dono escolher.** Duas abrem na noite
  azul (tese e JCP), as outras sete em papel; se ele achar que noite demais pesa, a do JCP pode ir
  para o papel com as gotas em tinta.
- **A estante dos guias** é uma abertura nova, fora do repertório da skill (as lombadas com a altura
  do tempo de leitura). Se entrar, vale registrar na skill.
- **"6 fontes oficiais por trás de cada número"** (metodologia) é frase nova, tirada do próprio
  documento (as seis fontes da seção 2); conferir se o dono quer essa afirmação.
- **O verbete do DY** mostra a conta de exemplo (R$ 3,20 ÷ R$ 40,00 = 8,0%) já no topo, marcada como
  ilustração; o rótulo "Glossário · letra D" aparece no topo e continua ao lado do texto.
- **O guia** mostra o autor e a data no topo (antes só no celular); a "conta, aberta" continua no
  exemplo numérico e agora move o cartão do topo.

- **Texto de busca que fere regra da skill, deixado como está:** a metodologia diz "feed gratuito"
  (palavra de pagamento) dentro do texto de B3; títulos e descrições não foram mexidos.
- **Trocado fora do texto de busca:** "Criar conta grátis" do menu e do muro da tese virou "Criar
  conta"; "Grátis, sem cartão de crédito" do fecho da tese saiu; o parágrafo do muro perdeu o
  "grátis". O botão do vazio de "Sua carteira" virou "Conectar minha carteira".
- **Fotos das notícias saíram.** A página atual mostra a imagem de cada veículo; aqui a manchete em
  serifa e a leitura fazem o trabalho. Se as fotos voltarem, vêm de sites de terceiros.
- **Imagens das teses saíram**, no lugar entrou a serrinha com o desempenho real.
- **Tese para visitante:** os vereditos e o diário aparecem abertos (na página atual vêm embaçados
  para quem não entrou); os ativos seguem com 2 de 5 abertos e o convite.
- **As trilhas (migalhas) saíram da tela** e ficaram como texto só para leitor de tela, sem link (a
  "Blog › Análise" do guia, por exemplo). O BreadcrumbList do JSON-LD segue igual; os links visíveis da
  trilha somem do HTML — confirmar se isso pesa para a busca.
- **Mais fraco, para olhar:** a série da tese tem só 24 pontos mensais (viraram 24 barras no topo); os textos longos dos
  ativos da tese vêm abertos (na página atual há "Ler tudo").
- **As gotas do JCP (R$ 825 / R$ 175)** são uma ilustração de R$ 1.000 em 40 gotas de R$ 25; está marcada assim.
- **A conversa do canto** (o lançador de IA que a página atual tem) não entrou nos protótipos.
- **Aviso regulatório** não está nas páginas; ao levar ao ar, decidir onde mora.
- O sumário do guia agrupa os 13 H2 em quatro capítulos só com rótulo e espaço; nenhum H2 novo.

## Não testado

Trackpad real, Safari e celular físico.
