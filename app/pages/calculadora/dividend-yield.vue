<script setup lang="ts">
// /calculadora/dividend-yield — PR10 fase 2.
// Contrato de UX: docs/redentia-nu/designs/Redentia Calculadoras Nu.dc.html
// (card creme de controles + sliders/chips, número-herói, gráfico, steps,
// fórmula, FAQ accordion) — mesma estrutura da referência juros-compostos.
// Contrato de SEO (regra nº1): TODO o texto da página antiga
// (Frontend/app/pages/calculadora/dividend-yield.vue) verbatim, na MESMA
// ordem de tags (h1 → h2/h3/h4 → p → li → tabela → FAQ). Muda o visual.
// Matemática = porte EXATO de Frontend/app/components/calculator/DividendYield.vue
// (3 modos: simples, on cost, projeção), na CalcDividendYieldSection. Path antigo preservado.

// A calculadora (estado, deep-links ?mode=&price=…&ticker=, as contas e os
// textos da análise) mora em components/calculadoras/dividend-yield/
// CalcDividendYieldSection.vue desde 21/10/2026, na frase.
//
// MODOS 'income' e 'target' (20/08/2026): o title desta página já é
// "Calculadora de Dividendos 2026: quanto você recebe por mês" desde a
// consolidação de canibalização de 03/08 — mas o número-herói era um
// PERCENTUAL nos três modos. A consulta que o title promete é de renda em
// reais, e a página respondia com uma métrica. Medida do Search Console
// (92 dias até 03/08) que justifica os dois modos novos:
//   simulador de dividendos          2.124 impr, pos 5,71
//   calculadora de dividendos mensais  413 impr, pos 6,48
//   simulador de dividendos mensais     61 impr, pos 5,23
//   calculadora de dividendos reinvestidos 93 impr, pos 2,69
// e o inverso ("quanto preciso pra viver de dividendos") é a página que
// investimentos.com.br ranqueia e a Redentia não tinha.
// Deliberadamente NÃO se criou /calculadora/dividendos: esta URL já carrega
// 2.527 impressões a 3,17% de CTR e o 03/08 consolidou o cluster aqui.
// URL nova re-dividiria o sinal que aquele commit acabou de juntar.
// CORREÇÃO (23/09/2026): as quatro linhas acima são da dimensão CONSULTA, sem
// página. Cruzadas com a página, essas impressões e posições eram da
// /calculadora/acoes; esta aqui aparecia na posição ~45. Os modos de renda
// ficam (respondem em reais, que é o que a pessoa pergunta), mas o cluster
// "calculadora/simulador de dividendos" é da acoes (bloco DONO DO CLUSTER lá).

// Data de atualização dinâmica (sinal de frescor — portado da página antiga).
const CONTENT_VERSION = '2026-12-08'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const lastUpdatedISO = lastUpdated.toISOString()

// Cenários populares — long-tail SEO via deep-links (texto/URLs verbatim).
const popularScenarios = [
  // Cenários de RENDA primeiro: são a intenção que o title da página promete
  // ("quanto você recebe por mês") e as consultas de maior volume do cluster.
  { label: 'Quanto rende R$ 100 mil em dividendos', sub: 'Carteira mista a 8% de DY', to: '/calculadora/dividend-yield?mode=income&patrimonio=100000&dy=8&aporte=1000&anos=10' },
  { label: 'Quanto preciso pra viver de dividendos', sub: 'Meta de R$ 5.000 por mês', to: '/calculadora/dividend-yield?mode=target&renda=5000&dy=8&inicial=50000&aporte=1000' },
  { label: 'Quanto rende R$ 1 milhão em dividendos', sub: 'Renda mensal a 8% de DY', to: '/calculadora/dividend-yield?mode=income&patrimonio=1000000&dy=8&aporte=0&anos=10' },
  { label: 'Renda de R$ 10 mil por mês', sub: 'Patrimônio necessário e prazo', to: '/calculadora/dividend-yield?mode=target&renda=10000&dy=8&inicial=100000&aporte=3000' },
  { label: 'Dividendos mensais com FIIs', sub: 'R$ 100 mil a 10% de DY', to: '/calculadora/dividend-yield?mode=income&patrimonio=100000&dy=10&aporte=1000&anos=10' },
  { label: 'Primeira renda: R$ 1.000 por mês', sub: 'Começando do zero', to: '/calculadora/dividend-yield?mode=target&renda=1000&dy=8&inicial=0&aporte=1000' },
  { label: 'Dividendos reinvestidos por 20 anos', sub: 'R$ 50 mil + R$ 1.000/mês', to: '/calculadora/dividend-yield?mode=income&patrimonio=50000&dy=8&aporte=1000&anos=20' },
  { label: 'Aposentar com R$ 15 mil de dividendos', sub: 'Meta de longo prazo', to: '/calculadora/dividend-yield?mode=target&renda=15000&dy=8&inicial=200000&aporte=5000' },
  { label: 'DY de ITUB4', sub: 'Banco Itaú', to: '/calculadora/dividend-yield?ticker=ITUB4' },
  { label: 'DY de PETR4', sub: 'Petrobras', to: '/calculadora/dividend-yield?ticker=PETR4' },
  { label: 'DY de BBAS3', sub: 'Banco do Brasil', to: '/calculadora/dividend-yield?ticker=BBAS3' },
  { label: 'DY de TAEE11', sub: 'Taesa, transmissão', to: '/calculadora/dividend-yield?ticker=TAEE11' },
  { label: 'DY de KLBN11', sub: 'Klabin, papel & celulose', to: '/calculadora/dividend-yield?ticker=KLBN11' },
  { label: 'DY de ALOS3', sub: 'Allos, shoppings', to: '/calculadora/dividend-yield?ticker=ALOS3' },
  { label: 'DY de VALE3', sub: 'Vale, mineradora', to: '/calculadora/dividend-yield?ticker=VALE3' },
  { label: 'DY de BBDC4', sub: 'Bradesco', to: '/calculadora/dividend-yield?ticker=BBDC4' },
  { label: 'DY de CMIG4', sub: 'Cemig, energia', to: '/calculadora/dividend-yield?ticker=CMIG4' },
  { label: 'DY de TRPL4', sub: 'ISA Cteep, transmissão', to: '/calculadora/dividend-yield?ticker=TRPL4' },
  { label: 'DY de BRSR6', sub: 'Banrisul', to: '/calculadora/dividend-yield?ticker=BRSR6' },
  { label: 'DY on cost, comprou a R$ 20, vale R$ 30', sub: 'Exemplo clássico', to: '/calculadora/dividend-yield?purchase=20&current=30&div=1.50' },
  { label: 'DY de HGLG11', sub: 'CSHG Logística (FII tijolo)', to: '/calculadora/dividend-yield?ticker=HGLG11' },
  { label: 'DY de KNCR11', sub: 'Kinea Rendimentos (FII papel)', to: '/calculadora/dividend-yield?ticker=KNCR11' },
  { label: 'DY de SNLG11', sub: 'Suno Logística (FII high-yield)', to: '/calculadora/dividend-yield?ticker=SNLG11' },
  { label: 'DY de GGRC11', sub: 'GGR Covepi (FII logística)', to: '/calculadora/dividend-yield?ticker=GGRC11' },
  { label: 'DY de DIVD11', sub: 'Maxi Renda (FII alto yield)', to: '/calculadora/dividend-yield?ticker=DIVD11' },
]

// QUANTO INVESTIR PARA RECEBER R$ X POR MÊS (08/12/2026, revisão de SEO).
// A busca "quanto investir para receber R$ 1.000 por mês de dividendos" não
// tinha página da Aportou que respondesse, e a conta inversa já existia aqui
// (modo "Quanto preciso", 20/08), escondida: não abre por padrão e nenhum
// título fazia a pergunta. A seção à vista leva a pergunta no H2 e esta
// tabela. Aritmética pura, sem ativo: patrimônio = renda mensal × 12 ÷ DY,
// a mesma conta do metaDeRenda() da CalcDividendYieldSection. Conferida
// pela volta (patrimônio × DY ÷ 12 = renda) em cada célula.
// "Calculadora/simulador de dividendos" NÃO entram nos títulos daqui: são
// termos da /calculadora/acoes (bloco DONO DO CLUSTER lá).
const metaRendaDys = [6, 8, 10, 12]
const metaRendaRows = [500, 1000, 2000, 5000].map((renda) => [
  `R$ ${renda.toLocaleString('pt-BR')}`,
  ...metaRendaDys.map((dy) => `R$ ${Math.round((renda * 12) / (dy / 100)).toLocaleString('pt-BR')}`),
])
// O deep-link do modo "Quanto preciso" (o mesmo do cenário "Primeira renda").
const metaRendaLink = '/calculadora/dividend-yield?mode=target&renda=1000&dy=8&inicial=0&aporte=1000'

// Média de DY por tipo de ativo (tabela verbatim).
const dyTableRows = [
  ['Ações Blue Chips', '4-8%', 'Bancos, energia, saneamento'],
  ['Ações Growth', '0-3%', 'Reinvestem lucro no crescimento'],
  ['FIIs Tijolo', '8-12%', 'Logística, lajes corporativas, shoppings'],
  ['FIIs Papel', '9-13%', 'CRIs, debêntures'],
  ['Small Caps', '2-6%', 'Foco em crescimento, DY menor'],
  ['ETFs de Dividendos', '6-9%', 'Repassam os proventos das ações da carteira do fundo'],
]

// Tributação em 2026: Lei 15.270/2025 (art. 6º-A e 16-A da Lei 9.250/1995) e LC 224/2025, art. 8º.
const taxTodayItems = [
  '<strong>Dividendos de ações:</strong> isentos de IR pra pessoa física até R$ 50.000 por mês pagos pela mesma empresa. Acima disso, desde 1º de janeiro de 2026, a empresa retém 10% na fonte sobre o total pago no mês (Lei 15.270/2025).',
  '<strong>JCP (Juros sobre Capital Próprio):</strong> 17,5% retidos na fonte desde 1º de janeiro de 2026 (Lei Complementar 224/2025; eram 15% até 2025). A empresa abate o JCP como despesa e paga menos IR corporativo.',
  '<strong>FIIs (Fundos Imobiliários):</strong> rendimentos isentos pra pessoa física desde que o FII tenha 100 cotistas ou mais, seja negociado em bolsa e o investidor possua menos de 10% das cotas (Lei 11.033/2004).',
  '<strong>Ganho de capital (vender mais caro do que comprou):</strong> 15% sobre o lucro acima de R$ 20.000/mês de vendas (ações). 20% pra FIIs, sem isenção.',
]

const plChangesItems = [
  'A retenção é de 10% na fonte quando a mesma empresa paga mais de R$ 50.000 no mesmo mês à mesma pessoa física. A alíquota incide sobre o total pago no mês, não só sobre o que passa do limite.',
  'Vários pagamentos da mesma empresa no mesmo mês são somados. O limite é por empresa: receber de várias empresas não soma.',
  'Ficam fora da retenção os lucros apurados até 2025 com distribuição aprovada até 31 de dezembro de 2025, nas condições de transição da lei.',
  'Quem soma mais de R$ 600.000 de rendimentos no ano entra na tributação mínima, apurada na declaração a partir de 2027. Rendimento de FII, poupança, LCI e LCA não entram nessa base.',
]

const fiiItems = [
  '<strong>FIIs de tijolo:</strong> investem em imóveis físicos (logística, lajes corporativas, shoppings, hospitais). DY típico 8-10%, valor da cota oscila com o ciclo imobiliário.',
  '<strong>FIIs de papel:</strong> investem em CRIs (Certificados de Recebíveis Imobiliários) e debêntures, recebem juros. DY típico 9-13%, mais correlacionado com Selic e CDI.',
]

// Como usar — steps 01-05 (títulos h4 + texto verbatim).
const howToSteps = [
  { title: 'Escolha o Ativo (ou Insira Valores Manualmente)', html: 'Busque por ticker (PETR4, ITUB4, TAEE11) na lista. A calculadora também aceita valores manuais, útil pra ações fora da B3 ou simulações hipotéticas.' },
  { title: 'Veja o DY Atual', html: 'Modo Simples mostra o DY anual com base no preço atual e dividendos dos últimos 12 meses. É o mesmo número que aparece nos rankings de dividend yield.' },
  { title: 'Calcule o DY On Cost', html: 'Modo On Cost compara o DY atual com o DY no seu preço de compra original. Mostra quanto o dividendo de hoje representa sobre o que você pagou, separado da variação do preço.' },
  { title: 'Projete o DY Futuro', html: 'Modo Projeção usa LPA, payout ratio e crescimento estimado do lucro pra prever o DY em 1 e 3 anos. O resultado depende das premissas que você põe, e não é previsão.' },
  { title: 'Compare com a Média do Setor', html: 'Use a tabela de DY típico por categoria (blue chips, FIIs, growth) pra contextualizar o resultado. DY de 12% num blue chip pode ser sinal de risco, num FII de papel é normal.' },
]

const relatedRankings = [
  { to: '/ranking/maiores-dividend-yield', title: 'Maiores DY da B3', sub: 'Top 50 ações e FIIs por dividend yield' },
  { to: '/ranking/buy-and-hold', title: 'Buy and Hold (score 10)', sub: 'A nota de longo prazo, da maior para a menor' },
  { to: '/ranking/mais-baratas-bazin', title: 'Mais baratas pelo Bazin', sub: 'Desconto pelo método de Décio Bazin' },
]

// FAQs verbatim da página antiga (12). O FAQPage JSON-LD é emitido pelo
// NuFaqAccordion — fonte única, mesmo padrão do app antigo.
const faqItems = [
  // As 3 primeiras cobrem a intenção de RENDA (a que o title promete). Ficam
  // no topo porque o NuFaqAccordion abre a primeira por padrão e o Google
  // costuma puxar as primeiras entradas do FAQPage pro rich result.
  { q: 'Quanto rende R$ 100 mil em dividendos por mês?', a: 'Depende do dividend yield médio da carteira. A conta é Renda mensal = (Patrimônio × DY) ÷ 12. Com R$ 100.000 numa carteira a 8% de DY ao ano, são cerca de R$ 667 por mês. A 6%, R$ 500 por mês. A 10% (perfil mais carregado em FIIs), R$ 833 por mês. Esses números são ilustrativos: o DY de uma carteira real oscila conforme o payout das empresas e o preço das cotas, e dividendo não é contratual. Use o modo Renda mensal da calculadora acima pra rodar com o seu patrimônio e o seu yield.' },
  { q: 'Quanto preciso investir pra viver de dividendos?', a: 'Divida a renda anual desejada pelo dividend yield médio esperado: Patrimônio = (Renda mensal × 12) ÷ DY. Pra R$ 5.000 por mês a 8% de DY, são R$ 750.000. A 6%, R$ 1 milhão. A 10%, R$ 600.000. Duas ressalvas: o DY usado é passado, e um corte de payout reduz a renda sem aviso; e quanto mais a renda depende de poucos pagadores, mais um corte isolado pesa no total. O modo Quanto preciso da calculadora mostra também em quanto tempo você chega lá com o seu aporte mensal.' },
  // As duas de 08/12/2026: a pergunta da busca, com o valor da busca. Entram
  // no FAQPage pelo NuFaqAccordion, como as outras.
  { q: 'Quanto preciso investir para receber R$ 1.000 por mês em dividendos?', a: 'Multiplique a renda por 12 e divida pelo dividend yield: Patrimônio = (Renda mensal × 12) ÷ DY. Para R$ 1.000 por mês a 8% de DY, são R$ 12.000 ÷ 0,08 = R$ 150.000. A 6%, R$ 200.000; a 10%, R$ 120.000; a 12%, R$ 100.000. A conta é bruta e usa um DY passado, que não garante o dividendo dos próximos anos.' },
  { q: 'Quanto preciso investir para receber R$ 5.000 por mês em dividendos?', a: 'Pela mesma conta, R$ 60.000 por ano divididos pelo DY: R$ 750.000 a 8%, R$ 1 milhão a 6%, R$ 600.000 a 10% e R$ 500.000 a 12%. Se parte da renda vier como JCP, ela chega com 17,5% de IR retido na fonte, e o patrimônio para a mesma renda líquida sobe. Dividendo oscila e pode ser cortado, então o número é uma estimativa, não uma renda garantida.' },
  { q: 'A projeção considera a valorização das ações?', a: 'Não, e isso é proposital. A projeção aplica apenas o reinvestimento dos dividendos, usando a taxa mensal equivalente ao DY anual sobre o patrimônio acumulado mais os aportes. O preço da cota entra como constante. Projetar valorização transformaria a simulação em promessa de rendimento, e preço de ação não é previsível. O resultado deixa o preço de fora de propósito: no mundo real, a cota pode subir ou cair, e o dividendo pode ser cortado, e a conta não antecipa nenhum dos dois.' },
  { q: 'Qual é um bom Dividend Yield?', a: 'O DY sozinho não diz se um ativo é bom. Ele mede quanto foi pago nos últimos 12 meses em relação ao preço de hoje. Um DY baixo é comum em empresas que reinvestem o lucro no próprio negócio. Um DY muito alto pode vir de uma queda forte do preço ou de um pagamento extraordinário que não se repete. Em FIIs, o número costuma ser maior porque a lei obriga a distribuir a maior parte do resultado. Para ler o DY, olhe também o payout, o lucro recorrente e o histórico de pagamentos.' },
  { q: 'DY alto é sempre melhor?', a: 'Não. DY muito alto pode indicar três armadilhas: 1) Preço da ação caiu muito por algum problema na empresa (DY virou alto matematicamente, mas o ativo está em crise); 2) Dividendo extraordinário pontual que não vai se repetir (venda de ativo, distribuição de reserva); 3) Payout insustentável, empresa distribui mais do que deveria e vai cortar dividendo no próximo ciclo. Por isso o DY alto costuma ser lido junto com o payout ratio, o lucro recorrente e a dívida líquida.' },
  { q: 'O que é Payout Ratio e qual o ideal?', a: 'Payout é a porcentagem do lucro líquido que a empresa distribui em dividendos. Payout = (Dividendos ÷ Lucro Líquido) × 100. Não existe um payout certo para todas as empresas. Um payout baixo indica que a empresa retém mais lucro para reinvestir; um payout alto deixa menos folga, e uma queda no lucro tende a reduzir o dividendo. Para FIIs, a lei manda distribuir ao menos 95% do resultado apurado em regime de caixa (Lei 8.668/93).' },
  { q: 'Como projetar o Dividend Yield futuro?', a: 'Use a fórmula: DY Futuro = (LPA × Payout × (1 + Crescimento)^n) ÷ Preço Atual. Exemplo: ação a R$ 25, LPA de R$ 3, payout 50%, crescimento de 10% a.a. DY ano 1 = (3 × 1,1 × 0,5) ÷ 25 = 6,6%. DY ano 3 = (3 × 1,1³ × 0,5) ÷ 25 = 8%. DY ano 5 = (3 × 1,1⁵ × 0,5) ÷ 25 = 9,67%. O resultado só vale se as premissas se confirmarem: lucro, payout e crescimento mudam, e a fórmula não antecipa isso.' },
  { q: 'Dividendos têm imposto de renda no Brasil?', a: 'Desde 1º de janeiro de 2026, dividendos de ações seguem isentos de IR para a pessoa física até R$ 50.000 por mês pagos pela mesma empresa. Acima disso, a empresa retém 10% na fonte sobre o total pago no mês (Lei 15.270/2025). Rendimentos de FIIs continuam isentos nas condições da lei. Dois casos pagam imposto: 1) JCP (Juros sobre Capital Próprio) tem 17,5% de IR retido na fonte desde 2026 (eram 15% até 2025); 2) ganho de capital na venda de ações paga 15% sobre o lucro quando as vendas do mês passam de R$ 20 mil. Regra tributária muda: confira a legislação vigente antes de decidir.' },
  { q: 'Como ficou a tributação de dividendos em 2026?', a: 'A Lei 15.270/2025 vale desde 1º de janeiro de 2026. Quando a mesma empresa paga mais de R$ 50.000 no mesmo mês à mesma pessoa física, ela retém 10% na fonte sobre o total pago. Quem recebe menos que isso de cada empresa não tem retenção. Lucros apurados até 2025 com distribuição aprovada até 31 de dezembro de 2025 ficam fora, nas condições de transição da lei. Rendimentos de FIIs seguem isentos. Quem soma mais de R$ 600.000 de rendimentos no ano entra na tributação mínima, apurada na declaração a partir de 2027.' },
  { q: 'Qual a diferença entre FIIs de tijolo e FIIs de papel?', a: 'FIIs de tijolo investem em imóveis físicos (logística, lajes corporativas, shoppings, hospitais) e geram receita via aluguel. DY típico 8-10%, valor da cota oscila com o ciclo imobiliário. FIIs de papel investem em CRIs (Certificados de Recebíveis Imobiliários) e debêntures, recebem juros. DY típico 9-13%, mais correlacionado com Selic e CDI. Os dois respondem a riscos diferentes: vacância e ciclo imobiliário no tijolo, crédito e juros no papel.' },
  { q: 'Qual a diferença entre DY atual e DY on cost?', a: 'DY atual usa o preço de mercado de hoje. DY on cost usa o seu preço de compra. Exemplo hipotético: uma ação comprada a R$ 18 hoje vale R$ 30 e paga R$ 1,80 por ano. DY atual = 1,80÷30 = 6%. DY on cost = 1,80÷18 = 10%. O DY on cost mostra o dividendo de hoje sobre o que você pagou; ele sobe se o dividendo subir e cai se o dividendo cair. Não inclui a variação do preço, que entra no retorno total.' },
  { q: 'DY de FII e DY de ação são comparáveis?', a: 'Em parte. Ambos calculam dividendos sobre preço, mas são instrumentos diferentes. FIIs distribuem aluguéis ou juros recebidos (pago mensalmente, payout ~95%). Ações distribuem parte do lucro corporativo (frequência variável, payout 30-60% típico). FII de papel se compara mais com renda fixa indexada (CDI, IPCA+), enquanto FII de tijolo se compara com aluguel real. Ações que distribuem boa parte do lucro ficam mais perto dos FIIs nesse ponto, com mais oscilação de preço. Para comparar, use o DY líquido (após custos e imposto).' },
  { q: 'Quantas ações de dividendos preciso pra viver de renda?', a: 'Depende do gasto mensal e DY médio da carteira. Fórmula: Patrimônio = (Gasto Anual ÷ DY líquido). Exemplo: gasto de R$ 8.000/mês = R$ 96.000/ano. Carteira com DY médio de 8% líquido = R$ 1,2 milhão de patrimônio. Se for DY 6% = R$ 1,6 milhão. Se for 10% = R$ 960 mil. A conta não inclui inflação nem cortes de dividendo, e o DY usado é o passado. O número de ativos não sai da fórmula: depende do quanto a renda total oscila quando um pagador corta.' },
  { q: 'Como o crescimento dos dividendos impacta o DY on cost no longo prazo?', a: 'O DY on cost acompanha o dividendo, porque o preço de compra fica fixo. Um dividendo que cresce 8% ao ano dobra em cerca de 9 anos; um que cresce 10% ao ano, em cerca de 7. Exemplo hipotético: uma ação comprada a R$ 18 que pagava R$ 1,08 por ano (6% sobre a compra) e hoje paga R$ 2,80 tem DY on cost de 15,5%. O mesmo vale ao contrário: se o dividendo cair, o DY on cost cai junto. Dividendo passado não garante o futuro.' },
  { q: 'Posso usar essa calculadora para qualquer ativo?', a: 'Sim, a fórmula DY = Dividendos ÷ Preço funciona pra qualquer ativo gerador de renda: ações brasileiras, FIIs, ETFs (cuidado com reinvestimento automático), BDRs (cota de empresa estrangeira), até REITs americanos. Para ETFs que distribuem proventos, considere o yield distribuído líquido. Para investimentos no exterior, lembre da tributação local + tratado de bitributação. A calculadora cobre o caso brasileiro padrão; para outros mercados, ajuste o input manualmente.' },
]

// CANIBALIZAÇÃO, DESFEITA em 23/09/2026. Em 03/08 esta página assumiu
// "Calculadora de Dividendos" (e o H1 seguiu em 20/08) pra tomar o termo do
// guia /guias/calculadora-de-dividendos, com critério de reversão escrito
// antes: passar de 2.527 pra mais de 6.000 impressões/trimestre em 8 semanas.
// Não passou: 3.694 no trimestre até 20/09, de 0 a 4 cliques por semana, e
// posição 45–59 em "calculadora de dividendos". O diagnóstico de 03/08 olhou
// a página errada: por consulta × página, quem tinha o termo na posição ~6 até
// o cutover era a /calculadora/acoes, não o guia (que ficava em ~40). A
// dona do cluster agora é ela (bloco DONO DO CLUSTER em
// pages/calculadora/acoes.vue) e esta página volta pro termo dela, dividend
// yield. O title volta ao de antes de 03/08, como o critério mandava. O guia
// NÃO volta a "Calculadora de dividendos": seria o terceiro candidato ao
// mesmo termo; fica "Como calcular dividendos", intenção de artigo.
const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Dividend Yield', path: '/calculadora/dividend-yield' },
]
const veja = linksVejaTambem({ pagina: 'dy' })

usePageSeo({
  title: 'Calculadora de Dividend Yield 2026 - Grátis',
  description:
    'Calcule o dividend yield atual, on cost e projetado de qualquer ação ou FII da B3, e quanto a carteira paga por mês em reais. Tributação 2026. Grátis.',
  path: '/calculadora/dividend-yield',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Calculadora de Dividend Yield ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description:
        'Calculadora gratuita de dividend yield com 5 modos: renda mensal em reais, patrimônio necessário pra viver de dividendos, DY simples, DY on cost e projeção de DY. Cobre ações e FIIs da B3 com pré-seleção via URL.',
      featureList: [
        'Renda mensal de dividendos em reais a partir do patrimônio e do DY',
        'Patrimônio necessário pra viver de dividendos (conta inversa)',
        'Projeção de renda com dividendos reinvestidos e aporte mensal',
        'DY atual com preço e dividendos reais do ticker (deep-link)',
        'DY on cost (rentabilidade sobre o preço de compra)',
        'Projeção de DY em 1 e 3 anos via LPA + payout + crescimento',
        'Régua que mostra em que faixa de DY o resultado cai',
        'Cenários populares pré-preenchidos via URL (deep-link)',
        'Compatível com BDRs, ETFs e REITs (input manual)',
        // Era "Sem cadastro, sem propaganda, gratuito". featureList é a lista de
        // FUNCIONALIDADES do dado estruturado, não slot de argumento de venda:
        // ausência de cadastro não é feature, e ocupava uma das 9 vagas que o
        // Google lê pra entender o que a ferramenta faz.
        'Dividend yield atual, on cost e projetado',
      ],
    },
    // FAQPage schema é emitido pelo NuFaqAccordion via useHead — fonte única.
  ],
})
</script>

<template>
  <div>
    <!-- ============ Topo e conta na primeira tela (dono, 21/10/2026: "inspirado na Apple") ============ -->
    <!-- H1 alinhado ao title: os dois dizem "Calculadora de Dividend Yield"
         desde 23/09 (o bloco CANIBALIZAÇÃO acima conta por quê), por isso este
         h1 segue com o nome da calculadora, sem virar pergunta como os outros.
         "Calculadora de dividendos" é o termo da /calculadora/acoes. -->
    <CalcTopo desc="Escolha a conta e mude os números na frase. Em reais ou em percentual, de qualquer ação ou FII." :trilha="trilha">
      Calculadora de dividend yield de ações e FIIs
    </CalcTopo>

    <!-- ============ Calculadora na frase ============ -->
    <CalcDividendYieldSection section-id="dy" />

    <!-- eyebrow antigo + chips + atualizado (saíram do hero, texto preservado) -->
    <CalcMetaStrip
      label="Calculadora · Dividend Yield"
      :chips="['100% gratuito', 'Renda mensal em reais', 'Ações e FIIs', 'DY on cost + projeção']"
      :updated="lastUpdatedText"
    />

    <!-- a seção de CTA logo depois da conta e das tags (dono, 21/10/2026) -->
    <CalcFaixaCta
      compacta
      titulo="Veja como essa conta se adapta à sua vida."
      texto="Com a conta grátis da Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=dividend-yield' }"
      :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
    />

    <!-- ============ Cenários populares (deep-links, texto verbatim) ============ -->
    <CalcBand v-revelar tone="cream" title="Cenários populares de dividend yield">
      <template #dek>
        <p>Veja na hora o DY dos ativos mais buscados e os cenários on cost mais comuns. Basta clicar e a calculadora carrega já preenchida.</p>
      </template>
      <div class="dy__scenarios">
        <NuxtLink v-for="s in popularScenarios" :key="s.label" :to="s.to" class="dy__scenario">
          <span class="dy__scenario-label">{{ s.label }}</span>
          <span class="dy__scenario-sub">{{ s.sub }}</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <!-- ============ Quanto investir para receber R$ X por mês (08/12/2026):
         a conta inversa à vista, depois da conta e dos cenários e antes das
         sanfonas de texto longo. O porquê está no bloco metaRenda do script. ============ -->
    <CalcBand id="quanto-investir-renda" v-revelar tone="white" title="Quanto investir para receber R$ 1.000 por mês de dividendos">
      <template #dek>
        <p>Divida a renda que você quer por ano pelo dividend yield (DY) que espera. Para receber R$ 1.000 por mês com DY de 8% ao ano, você precisa de R$ 12.000 ÷ 0,08 = <strong>R$ 150.000</strong> investidos. Quanto menor o DY, maior o patrimônio para a mesma renda.</p>
      </template>
      <div class="dy__band-body">
        <div class="dy__prose">
          <p><strong>Patrimônio = (Renda mensal × 12) ÷ DY anual</strong>, com o DY em decimal (8% = 0,08). A tabela faz a conta para quatro rendas e quatro DYs.</p>
        </div>
        <div class="dy__meta-tabela">
          <CalcTableCard alinhar-numeros
            :columns="['Renda por mês', 'DY de 6%', 'DY de 8%', 'DY de 10%', 'DY de 12%']"
            :rows="metaRendaRows"
            note="Patrimônio necessário, em reais, antes de imposto. Conta: renda mensal × 12 ÷ DY."
          />
        </div>
        <div class="dy__prose dy__prose--mt">
          <p>O que a conta não diz:</p>
          <ul class="dy__list">
            <li><strong>DY passado não garante o futuro.</strong> Ele mostra o que um ativo pagou nos últimos 12 meses; os próximos 12 podem pagar mais, menos ou nada.</li>
            <li><strong>Dividendo oscila e pode ser cortado.</strong> A empresa decide quanto distribui conforme o lucro de cada ano, e um corte reduz a renda sem aviso.</li>
            <li><strong>A conta é bruta.</strong> O JCP chega com 17,5% de IR retido na fonte: se a renda viesse toda em JCP, R$ 1.000 líquidos por mês a 8% pediriam R$ 181.818, e não R$ 150.000. Dividendo de ações tem 10% retido sobre o total do mês quando a mesma empresa paga mais de R$ 50 mil por mês à mesma pessoa.</li>
            <li><strong>A média mensal não é o depósito do mês.</strong> A conta divide a renda do ano por 12; ações costumam pagar algumas vezes por ano.</li>
          </ul>
          <p>No modo <strong>Quanto preciso</strong> da calculadora, você põe a renda, o DY, quanto já tem investido e quanto guarda por mês, e a conta mostra o patrimônio que falta e em quanto tempo você chega lá, com os dividendos reinvestidos.</p>
          <p>Para a conta de viver de renda com a inflação, o INSS e a idade de parar, use a <NuxtLink to="/calculadora/aposentadoria">calculadora de viver de renda e aposentadoria</NuxtLink>.</p>
        </div>
        <div class="dy__meta-acao">
          <NuBotaoSeta :to="metaRendaLink" variante="contorno" tamanho="m">Fazer a conta com os seus números</NuBotaoSeta>
        </div>
      </div>
    </CalcBand>

    <!-- ============ Conteúdo educacional (texto verbatim, bandas do design) ============ -->
    <CalcSplit v-revelar tone="white">
      <template #title>Simulador de dividend yield grátis e online</template>
      <div class="dy__prose">
        <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
        <p>Dividend Yield (DY) é o percentual de dividendos pagos em relação ao preço da ação: <strong>DY = (Dividendos Anuais ÷ Preço) × 100</strong>. Exemplo: ITUB4 a R$ 28,00 com R$ 1,80 anual tem DY de 6,4%. O número mostra quanto foi pago sobre o preço de hoje, não se o pagamento vai se repetir. Esta calculadora mostra DY atual, projetado e on cost (no seu preço de compra).</p>
        <p>Use a calculadora acima para simular o DY de qualquer ação ou FII da B3 em segundos. Serve para ver, lado a lado, quanto cada ativo pagou em relação ao preço.</p>
      </div>
    </CalcSplit>

    <!-- ============ Modos de renda: a conta em reais (SEO do cluster
         "calculadora de dividendos mensais" / "quanto preciso pra viver de
         dividendos") ============ -->
    <CalcSplit v-revelar tone="cream">
      <template #title>Quanto você recebe de dividendos por mês</template>
      <template #dek>
        <p>O dividend yield responde em percentual, mas a pergunta de quem investe pra renda é em reais: quanto cai na conta todo mês. Os modos <strong>Renda mensal</strong> e <strong>Quanto preciso</strong> da calculadora fazem as duas pontas dessa conta.</p>
      </template>
      <div class="dy__formula-block">
        <CalcFormulaCard
          tone="white"
          :terms="[
            { sym: 'Patrimônio', desc: 'total investido em ações e FIIs pagadores' },
            { sym: 'DY médio', desc: 'dividend yield ponderado da carteira, ao ano' },
          ]"
        >Renda mensal = (Patrimônio × DY) ÷ 12</CalcFormulaCard>
        <div class="dy__formula-example">
          <p><strong>Exemplo ilustrativo:</strong> R$ 100.000 numa carteira com DY médio de 8% ao ano</p>
          <p class="dy__formula-accent">Renda = (100.000 × 0,08) ÷ 12 = R$ 666,67 por mês</p>
        </div>
      </div>
      <div class="dy__prose dy__prose--mt">
        <p>A conta inversa é a que responde "quanto preciso pra viver de dividendos": divida a renda anual que você quer pelo DY médio esperado. Pra R$ 5.000 por mês (R$ 60.000 por ano) a 8% de DY, o patrimônio necessário é de R$ 750.000. A 6%, sobe pra R$ 1 milhão. A 10%, cai pra R$ 600.000. O yield que você assume muda a meta em centenas de milhares de reais, e é por isso que ele é um slider e não um número fixo.</p>
      </div>
    </CalcSplit>

    <CalcSplit v-revelar tone="white" title-tag="h3" size="sm">
      <template #title>Dividendos reinvestidos: como a projeção é feita</template>
      <div class="dy__prose">
        <p>Quando você reinveste os dividendos, cada pagamento compra mais cotas, que passam a pagar dividendos também. A projeção da calculadora aplica a taxa mensal equivalente ao DY anual, <strong>(1 + DY)<sup>1/12</sup> − 1</strong>, sobre o patrimônio acumulado mais os aportes do período.</p>
        <p>Uma escolha deliberada: a projeção considera <strong>apenas o reinvestimento dos dividendos</strong>. A valorização da cota não entra na conta. Projetar valorização transformaria a simulação em promessa de rendimento, e o preço de uma ação não é previsível. O número deixa o preço de fora de propósito: no mundo real, a cota pode subir ou cair, e o dividendo pode ser cortado, e a conta não antecipa nenhum dos dois.</p>
        <p>Duas coisas que a calculadora não desconta e você deve considerar: JCP tem 17,5% de imposto retido na fonte desde 2026 (dividendos de ações são isentos pra pessoa física até R$ 50 mil por mês da mesma empresa, e rendimentos de FII seguem isentos nas condições da lei), e o DY médio de uma carteira real oscila ano a ano conforme o payout das empresas.</p>
      </div>
    </CalcSplit>

    <CalcSplit v-revelar tone="cream">
      <template #title>O que é Dividend Yield?</template>
      <div class="dy__prose">
        <p>Dividend Yield (DY) é um indicador que mostra quanto uma empresa paga em dividendos em relação ao preço da ação. É expresso em porcentagem anual e é fundamental para quem investe buscando renda passiva.</p>
      </div>
      <div class="dy__formula-block">
        <CalcFormulaCard tone="white">Dividend Yield = (Dividendos Anuais ÷ Preço da Ação) × 100</CalcFormulaCard>
        <div class="dy__formula-example">
          <p><strong>Exemplo:</strong> Ação custa R$ 25 e paga R$ 1,50/ano em dividendos</p>
          <p class="dy__formula-accent">DY = (1,50 ÷ 25) × 100 = 6% ao ano</p>
        </div>
      </div>
    </CalcSplit>

    <CalcSplit v-revelar tone="white" title-tag="h3" size="sm">
      <template #title>DY On Cost, O Verdadeiro Retorno</template>
      <div class="dy__prose">
        <p>DY on cost é o dividend yield calculado sobre o seu preço de compra, não o preço atual. Se você comprou uma ação por R$ 20 e ela vale R$ 30 hoje, mas continua pagando R$ 1,50 de dividendo, seu DY on cost é 7,5% (1,50÷20), não 5% (1,50÷30).</p>
        <p>O preço de compra fica fixo, então o DY on cost sobe quando o dividendo sobe e cai quando o dividendo cai. Ele não mede o retorno total, porque deixa de fora a variação do preço, e um DY on cost alto não diz nada sobre o que o ativo vai pagar daqui para frente.</p>
      </div>
    </CalcSplit>

    <CalcBand v-revelar tone="cream" title="Média de DY por Tipo de Ativo">
      <div class="dy__band-body">
        <CalcTableCard alinhar-numeros
          :columns="['Tipo de Ativo', 'DY Típico', 'Observações']"
          :rows="dyTableRows"
          :accent-col="1"
        />
      </div>
    </CalcBand>

    <CalcSplit v-revelar tone="white">
      <template #title>Tributação de Dividendos no Brasil (Lei e Mudanças 2026)</template>
      <template #dek>
        <p>Até 2025, dividendos pagos por empresas a pessoa física eram isentos de Imposto de Renda, sem limite. Desde 1º de janeiro de 2026 vale a Lei 15.270/2025: a isenção continua até R$ 50.000 por mês pagos pela mesma empresa, e acima disso há retenção de 10% na fonte. O JCP passou de 15% para 17,5%. Veja como a regra ficou para ações, JCP e FIIs.</p>
      </template>
      <template #left>
        <h3 class="dy__sub">Como funciona em 2026</h3>
      </template>
      <div class="dy__tile">
        <ul class="dy__list">
          <!-- conteúdo local confiável (strong) — eslint-disable-next-line vue/no-v-html -->
          <li v-for="(item, i) in taxTodayItems" :key="i" v-html="item" />
        </ul>
      </div>
    </CalcSplit>

    <CalcSplit v-revelar tone="cream" title-tag="h3" size="sm">
      <template #title>O que mudou em 2026 (Lei 15.270/2025)</template>
      <template #dek>
        <p>O Projeto de Lei 1.087/2025 virou a Lei 15.270/2025, em vigor desde 1º de janeiro de 2026. Dividendos pagos a pessoa física acima de R$ 50.000 por mês pela mesma empresa têm 10% retidos na fonte. Quem recebe de R$ 5.000 a R$ 10.000 por mês em dividendos fica longe do limite, que é contado empresa por empresa.</p>
      </template>
      <div class="dy__tile">
        <h4 class="dy__h4 dy__h4--accent">O que a lei diz</h4>
        <ul class="dy__list">
          <li v-for="(item, i) in plChangesItems" :key="i">{{ item }}</li>
        </ul>
      </div>
      <div class="dy__prose dy__prose--mt">
        <p>Na prática: some o que cada empresa paga a você por mês e compare com R$ 50.000. Abaixo disso, nada muda no dividendo. O JCP tem 17,5% retidos em qualquer valor. A compensação do imposto retido e a tributação mínima são apuradas na declaração anual: quem está perto dos limites precisa de conta individual, com contador.</p>
      </div>
    </CalcSplit>

    <CalcSplit v-revelar tone="white" title-tag="h3" size="sm">
      <template #title>FIIs com Dividendos Mensais</template>
      <template #dek>
        <p>FIIs (Fundos de Investimento Imobiliário) costumam pagar rendimentos todo mês, isentos de IR para a pessoa física nas condições da lei. Por lei, distribuem 95% ou mais do lucro do fundo, geralmente todo mês (até o dia 25). Existem dois grandes blocos com perfis distintos.</p>
      </template>
      <div class="dy__tile">
        <ul class="dy__list">
          <!-- conteúdo local confiável (strong) — eslint-disable-next-line vue/no-v-html -->
          <li v-for="(item, i) in fiiItems" :key="i" v-html="item" />
        </ul>
        <p class="dy__card-p dy__card-p--mt">
          Os dois tipos reagem a coisas diferentes. No tijolo, o rendimento depende de aluguel e vacância, e a cota acompanha o ciclo imobiliário. No papel, depende dos juros e da inflação dos títulos da carteira e do risco de crédito de quem os emitiu. O rendimento de um mês não garante o do mês seguinte.
        </p>
      </div>
    </CalcSplit>

    <!-- ============ Como usar (anatomia EXATA do design: banda creme + card branco de steps) ============ -->
    <CalcBand v-revelar tone="cream" title="Como Usar a Calculadora de Dividend Yield">
      <div class="dy__band-body"><CalcSteps :steps="howToSteps" /></div>
    </CalcBand>

    <!-- ============ FAQ (anatomia EXATA do design: banda creme, cards brancos, pill IA) ============ -->
    <CalcSplit v-revelar tone="cream" wide>
      <template #title>Perguntas Frequentes sobre Dividend Yield</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :items="faqItems" surface="white" />
    </CalcSplit>

    <!-- ============ Termos do glossário (link interno — ver o cabeçalho de
         CalcGlossaryLinks.vue pro número que motivou) ============ -->
    <CalcBand v-revelar tone="white" title="Termos usados neste cálculo">
      <template #dek>
        <p>O que cada conceito da calculadora significa, explicado em uma página só.</p>
      </template>
      <div class="dy__band-body">
        <CalcGlossaryLinks :slugs="['dividend-yield', 'proventos', 'payout', 'jscp', 'fii', 'fundos-tijolo', 'fundos-papel', 'come-cotas']" />
      </div>
    </CalcBand>

    <!-- ============ Rankings + outras ferramentas + E-E-A-T + CTA ============ -->
    <CalcBand v-revelar tone="cream" title="Rankings Relacionados">
      <template #dek>
        <p>Listas atualizadas diariamente com os ativos da B3 ordenados por indicador.</p>
      </template>
      <div class="dy__grid-cards">
        <NuxtLink v-for="r in relatedRankings" :key="r.to" :to="r.to" class="dy__card-link">
          <h3 class="dy__card-link-title">{{ r.title }}</h3>
          <p class="dy__card-p">{{ r.sub }}</p>
        </NuxtLink>
      </div>
    </CalcBand>

    <CalcBand v-revelar tone="white" title="Outras Ferramentas">
      <div class="dy__grid-cards">
        <!-- A dona de "calculadora/simulador de dividendos" (bloco DONO DO
             CLUSTER em pages/calculadora/acoes.vue), com a âncora dela. -->
        <NuxtLink to="/calculadora/acoes" class="dy__card-link">
          <h3 class="dy__card-link-title">Simulador de Dividendos</h3>
          <p class="dy__card-p">Quanto uma ação teria rendido com dividendos reinvestidos</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/planejamento" class="dy__card-link">
          <h3 class="dy__card-link-title">Planejamento Patrimonial</h3>
          <p class="dy__card-p">Tempo até a meta com aporte mensal</p>
        </NuxtLink>
        <NuxtLink to="/calculadora/preco-teto" class="dy__card-link">
          <h3 class="dy__card-link-title">Preço Teto</h3>
          <p class="dy__card-p">Veja se a ação está barata</p>
        </NuxtLink>
      </div>

      <aside class="dy__eeat">
        <p class="dy__eeat-title">Metodologia revisada pela equipe de análise da Aportou</p>
        <p class="dy__eeat-p">
          Cálculos baseados nas fórmulas clássicas de avaliação por dividendos (DY = Dividendos ÷ Preço, DY on cost = Dividendos ÷ Preço de Compra) e referenciam a metodologia de Décio Bazin e Luiz Barsi para análise de pagadoras de dividendos no mercado brasileiro. Os tickers exibidos vêm da B3 em tempo real via API oficial.
        </p>
        <p class="dy__eeat-small">
          Fontes: <a href="https://www.b3.com.br" target="_blank" rel="noopener nofollow" class="dy__link">B3 (Brasil, Bolsa, Balcão)</a>,
          <a href="https://www.cvm.gov.br" target="_blank" rel="noopener nofollow" class="dy__link">CVM</a>,
          <a href="https://www.bcb.gov.br" target="_blank" rel="noopener nofollow" class="dy__link">Banco Central do Brasil</a>.
        </p>
      </aside>
    </CalcBand>

    <NuVejaTambem :links="veja" />

    <!-- a faixa azul de ponta a ponta, fora da última faixa de texto (dono, 21/10/2026) -->
    <CalcFaixaCta
      titulo="Compare o dividend yield da B3"
      texto="Compare dividend yield de todas as ações e FIIs da B3 em tempo real."
      :primario="{ label: 'Ver ranking de dividendos', to: '/ranking/maiores-dividend-yield' }"
      :secundario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=dividend-yield' }"
    />
  </div>
</template>

<style scoped>
/* ——— tipografia compartilhada (classes do exemplar jc__, mesmos valores) ——— */
.dy__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
/* robustez (11/11/2026): título de cartão que não é link fica em carvão (azul é o que se clica ou se mexe) */
.dy__h4--accent { color: var(--nu-ink); }
.dy__link { text-decoration: underline; }
.dy__link:hover { color: var(--nu-blue-text); }

/* ——— prosa da coluna direita (bandas split do design) ——— */
.dy__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  line-height: 1.7;
}
.dy__prose p:last-child { margin-bottom: 0; }
.dy__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.dy__prose--mt { margin-top: 18px; }
.dy__prose a {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.dy__prose a:hover { text-decoration-color: currentColor; }

/* ——— sub-heading dentro da coluna esquerda do split ——— */
.dy__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }

/* ——— corpo de banda centrada (card 1080 do design) ——— */
.dy__band-body { margin-top: clamp(30px, 4vw, 48px); }

/* ——— cenários populares ——— */
.dy__scenarios {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.dy__scenario {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-tile); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 3px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.dy__scenario:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.dy__scenario:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.dy__scenario:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.dy__scenario-label { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.dy__scenario-sub { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— tiles (cards do conteúdo; creme em banda branca, branco em banda creme) ——— */
.dy__tile { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px; }
.cbd--cream .dy__tile,
.csp--cream .dy__tile { background: var(--nu-white); }
.dy__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.dy__card-p--mt { margin-top: 12px; }
.dy__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.7; }
.dy__list li + li { margin-top: 8px; }
.dy__list :deep(strong) { color: var(--nu-ink); font-weight: var(--nu-w-forte); }

/* ——— fórmula (exemplo centrado abaixo do card) ——— */
.dy__formula-block { margin-top: 22px; }
.dy__formula-example { margin-top: 14px; text-align: center; }
.dy__formula-example p { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6; }
.dy__formula-example p strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.dy__formula-accent { color: var(--nu-blue-text) !important; font-weight: var(--nu-w-medio) !important; margin-top: 4px !important; font-variant-numeric: tabular-nums; }

/* ——— cards-link (rankings / outras ferramentas) ——— */
.dy__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  /* 1080 cabe os 3 cards (3 × 320 + gaps) numa linha só */
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.dy__card-link {
  background: var(--nu-cream); box-shadow: var(--nu-shadow-quente); border-radius: var(--nu-r-panel); padding: 26px;
  display: flex; flex-direction: column; gap: 6px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.cbd--cream .dy__card-link { background: var(--nu-white); }
.dy__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.dy__card-link:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.dy__card-link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.dy__card-link-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }

/* ——— pills / E-E-A-T / CTA ——— */
.dy__eeat {
  background: var(--nu-white); border-radius: var(--nu-r-card-lg);
  padding: clamp(24px, 3vw, 36px); margin: clamp(44px, 6vw, 72px) auto 0; max-width: 980px;
}
.dy__eeat-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.dy__eeat-p { margin: 10px 0 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.65; }
.dy__eeat-small { margin: 12px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
/* quanto investir para receber R$ X por mês (08/12/2026): a tabela e o botão na régua da seção */
.dy__meta-tabela { margin-top: 18px; }
.dy__prose .dy__list { margin: 0 0 16px; font-size: var(--nu-fs-md); }
.dy__meta-acao { margin-top: 22px; }
</style>
