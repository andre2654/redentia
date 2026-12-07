<script setup lang="ts">
// /calculadora/acoes — simulador de investimento em ações (PR10, fase 2).
// Contrato de UX: docs/redentia-nu/designs/Redentia Calculadoras Nu.dc.html
// (kit da fase 1: CalcShell + sliders + número-herói + gráfico + steps + FAQ).
// Contrato de SEO (regra nº1): TODO o texto da página antiga
// (Frontend/app/pages/calculadora/acoes.vue) verbatim, na MESMA ordem de tags
// (h1 → h2/h3/h4 → p → li → tabela → FAQ). Muda o visual, não o conteúdo.
// Path antigo mantido (/calculadora/acoes) — preserva URL equity e deep-links
// (?initial=&monthly=&years=&reinvest=&tickers=), lidos pelo simulador.

// Data de atualização dinâmica (sinal de frescor — portado da página antiga).
const CONTENT_VERSION = '2026-10-20'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const lastUpdatedISO = lastUpdated.toISOString().slice(0, 10)

// Cenários populares — long-tail SEO via deep-links (texto/URLs verbatim).
const popularScenarios = [
  { label: 'ITUB4 + dividendos 10 anos', sub: 'R$ 10k inicial + R$ 500/mês', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=ITUB4' },
  { label: 'Carteira blue chips 5 anos', sub: 'ITUB4, VALE3, PETR4', to: '/calculadora/acoes?initial=15000&monthly=900&years=5&reinvest=1&tickers=ITUB4,VALE3,PETR4' },
  { label: 'PETR4 puro 5 anos', sub: 'Petrobras com dividendos', to: '/calculadora/acoes?initial=10000&monthly=500&years=5&reinvest=1&tickers=PETR4' },
  { label: 'VALE3, 10 anos com dividendos', sub: 'Mineração na carteira', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=VALE3' },
  { label: 'Carteira FIIs (HGLG11, KNCR11)', sub: 'Renda passiva mensal', to: '/calculadora/acoes?initial=10000&monthly=600&years=5&reinvest=1&tickers=HGLG11,KNCR11' },
  { label: 'BBDC4, banco com dividendos', sub: 'Bradesco 10 anos', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=BBDC4' },
  { label: 'Carteira diversificada 20% cada', sub: 'ITUB4, VALE3, PETR4, WEGE3, BBDC4', to: '/calculadora/acoes?initial=20000&monthly=1000&years=10&reinvest=1&tickers=ITUB4,VALE3,PETR4,WEGE3,BBDC4' },
  { label: 'Top dividendos 10 anos', sub: 'TAEE11 + BBSE3', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=TAEE11,BBSE3' },
  { label: 'MGLU3 vs ITUB4', sub: 'Growth vs value 5 anos', to: '/calculadora/acoes?initial=10000&monthly=500&years=5&reinvest=1&tickers=MGLU3,ITUB4' },
  { label: 'WEGE3 puro, 10 anos', sub: 'Indústria com forte crescimento', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=WEGE3' },
  { label: 'Tesouro vs Bolsa', sub: 'R$ 500/mês comparativo', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=BOVA11' },
  { label: 'Carteira small caps', sub: 'Setor de crescimento agressivo', to: '/calculadora/acoes?initial=10000&monthly=600&years=5&reinvest=1&tickers=SMAL11' },
  { label: 'BBAS3, banco estatal 10 anos', sub: 'Banco do Brasil DY 8-12%', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=BBAS3' },
  { label: 'ABEV3 defensiva 10 anos', sub: 'Ambev, dividendos previsíveis', to: '/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=ABEV3' },
]

const whyCards = [
  { title: 'Aprender com o Passado', body: 'Entenda como diferentes ações se comportaram em crises, recuperações e momentos de euforia. O passado não garante o futuro, mas ensina muito.' },
  { title: 'Testar Estratégias', body: 'Compare diferentes abordagens: aporte único vs aportes mensais, reinvestir dividendos vs sacar, concentrar em poucas ações vs diversificar.' },
  { title: 'Avaliar Dividendos', body: 'Veja o impacto real dos dividendos no retorno total. Muitas vezes, proventos representam 30-50% do ganho total em ações de qualidade.' },
  { title: 'Comparar Ativos', body: 'Simule múltiplos ativos simultaneamente e compare o desempenho. Descubra quais setores e empresas performaram melhor.' },
]

const howToSteps = [
  { title: 'Selecione as Ações', html: 'Use a busca para encontrar ações (ex: PETR4, VALE3, ITUB4) ou FIIs que você quer analisar. Você pode adicionar múltiplos ativos para comparação.' },
  { title: 'Defina o Valor Inicial', html: 'Insira quanto você teria investido inicialmente. Se você adicionar múltiplas ações, o valor será dividido igualmente entre elas.' },
  { title: 'Configure Aportes Mensais', html: 'Defina se você faria aportes mensais e de quanto. O simulador comprará ações a cada mês pelos preços reais históricos.' },
  { title: 'Escolha o Período', html: 'Selecione quantos anos você quer simular. Períodos mais longos mostram melhor o poder do tempo no mercado.' },
  { title: 'Reinvestir Dividendos', html: 'Marque esta opção para reinvestir automaticamente todos os dividendos e JCP recebidos. Isso acelera muito o crescimento patrimonial.' },
]

const proventoCards = [
  { title: 'Dividendos', body: 'Distribuição de lucro líquido. Isentos de IR. Pagos periodicamente por empresas lucrativas.' },
  { title: 'Juros sobre Capital Próprio (JCP)', body: 'Remuneração aos acionistas que a empresa pode deduzir do IR. Tem 15% de IR retido na fonte, mas ainda assim vantajoso.' },
  { title: 'Bonificações', body: 'Novas ações distribuídas gratuitamente aos acionistas, geralmente quando a empresa capitaliza reservas.' },
]

interface ExampleCard {
  heading: string
  scenario: string[]
  result: string
  sub: string
  note: string
  negative?: boolean
}

const exampleCards: ExampleCard[] = [
  {
    heading: 'Exemplo 1: Blue Chips - Petrobras (PETR4)',
    scenario: ['Investimento inicial: R$ 10.000', 'Aporte mensal: R$ 500', 'Período: 5 anos (2019-2024)', 'Dividendos reinvestidos: Sim'],
    result: 'Resultado aproximado: R$ 55.000 - R$ 65.000',
    sub: 'Total investido: R$ 40.000 | Ganho: R$ 15.000 - R$ 25.000',
    note: 'PETR4 teve forte volatilidade mas pagou dividendos generosos, especialmente em 2022-2024.',
  },
  {
    heading: 'Exemplo 2: Dividendos Consistentes - Itaú (ITUB4)',
    scenario: ['Investimento inicial: R$ 20.000', 'Aporte mensal: R$ 1.000', 'Período: 10 anos (2014-2024)', 'Dividendos reinvestidos: Sim'],
    result: 'Resultado aproximado: R$ 280.000 - R$ 320.000',
    sub: 'Total investido: R$ 140.000 | Ganho: R$ 140.000 - R$ 180.000',
    note: 'ITUB4 é conhecida por pagar dividendos consistentes, com Dividend Yield médio de 4-6% a.a.',
  },
  {
    heading: 'Exemplo 3: Growth Stock - Magazine Luiza (MGLU3)',
    scenario: ['Investimento inicial: R$ 10.000', 'Aporte mensal: R$ 500', 'Período: 5 anos (2019-2024)', 'Dividendos: Poucos ou nenhum'],
    result: 'Resultado aproximado: R$ 15.000 - R$ 25.000',
    sub: 'Total investido: R$ 40.000 | Perda: R$ 15.000 - R$ 25.000',
    note: 'MGLU3 teve crescimento explosivo até 2020, mas forte queda após pandemia. Exemplo de alta volatilidade.',
    negative: true,
  },
  {
    heading: 'Exemplo 4: Banco do Brasil (BBAS3), banco estatal com DY 8-12%',
    scenario: ['Investimento inicial: R$ 10.000', 'Aporte mensal: R$ 500', 'Período: 10 anos', 'Dividendos reinvestidos: Sim'],
    result: 'Resultado aproximado: R$ 90.000 - R$ 120.000',
    sub: 'Total investido: R$ 70.000 | Ganho: R$ 20.000 - R$ 50.000',
    note: 'BBAS3 é dos maiores pagadores de dividendos da B3, com DY de 8-12% em vários anos. Sensível a ciclo político, mas balanço sólido.',
  },
  {
    heading: 'Exemplo 5: Ambev (ABEV3), defensiva com dividendos previsíveis',
    scenario: ['Investimento inicial: R$ 10.000', 'Aporte mensal: R$ 500', 'Período: 10 anos', 'Dividendos reinvestidos: Sim'],
    result: 'Resultado aproximado: R$ 65.000 - R$ 85.000',
    sub: 'Total investido: R$ 70.000 | Ganho: até R$ 15.000',
    note: 'ABEV3 é uma defensiva clássica: DY menor (3-5%) mas previsível, baixa volatilidade. Não brilha em ciclos de bolsa em alta, mas segura bem em crises.',
  },
]

const portfolioRows = [
  ['ITUB4', 'Itaú Unibanco', 'Bancos', '20%'],
  ['VALE3', 'Vale', 'Mineração', '15%'],
  ['WEGE3', 'WEG', 'Bens Industriais', '15%'],
  ['PETR4', 'Petrobras', 'Petróleo', '15%'],
  ['BBDC4', 'Bradesco', 'Bancos', '15%'],
  ['BBAS3', 'Banco do Brasil', 'Bancos', '10%'],
  ['RENT3', 'Localiza', 'Serviços', '10%'],
]

const tipCards = [
  { title: '1. Invista no Longo Prazo', body: 'Ações são voláteis no curto prazo, mas historicamente rentáveis em 10+ anos. Não invista dinheiro que você vai precisar em menos de 5 anos.' },
  { title: '2. Diversifique Sempre', body: 'Nunca coloque todos os ovos na mesma cesta. Diversifique entre setores e tipos de ações. Use o simulador para testar diferentes combinações.' },
  { title: '3. Reinvista os Dividendos', body: 'Principalmente na fase de acumulação. O efeito composto dos dividendos pode dobrar seu patrimônio ao longo de 20-30 anos.' },
  { title: '4. Estude as Empresas', body: 'Não compre ações só porque alguém recomendou. Entenda o negócio, analise fundamentos e use o simulador para ver o histórico.' },
  { title: '5. Mantenha Aportes Regulares', body: 'Invista mensalmente, independente do momento do mercado. Isso reduz risco de timing e constrói disciplina.' },
  { title: '6. Não Se Desespere em Crises', body: 'Quedas fazem parte. Historicamente, quem manteve investido em crises saiu ganhando. Use quedas para comprar mais barato.' },
]

const relatedRankings = [
  { to: '/ranking/maiores-altas-mes', title: 'Maiores altas do mês', sub: 'Top performers nos últimos 30 dias' },
  { to: '/ranking/maiores-altas-12-meses', title: 'Maiores altas de 12 meses', sub: 'Quem mais valorizou no último ano' },
  { to: '/ranking/maiores-receitas', title: 'Maiores receitas', sub: 'Top empresas por faturamento TTM' },
]

// FAQs verbatim da página antiga (15; brand.name/brand.url resolvidos pra
// Redentia/redentia.com.br). O FAQPage JSON-LD é emitido pelo NuFaqAccordion
// — fonte única, mesmo padrão do app antigo (MoleculesFAQ).
const faqItems = [
  { q: 'Os resultados do simulador são precisos?', a: 'Sim. Usamos dados históricos reais da B3, incluindo preços de fechamento ajustados, dividendos e JCP pagos. Lembre-se que rentabilidades passadas não garantem retornos futuros. O simulador serve para análise histórica e aprendizado, não para prever o futuro.' },
  { q: 'Por que reinvestir dividendos é importante?', a: 'Reinvestir dividendos cria um efeito composto poderoso. Você usa os proventos para comprar mais ações, que geram mais dividendos, e assim por diante. Em 20-30 anos, a diferença entre reinvestir ou sacar pode representar 100-200% a mais de patrimônio. Para quem está acumulando riqueza, reinvestir é essencial.' },
  { q: 'Qual a diferença entre ações ON e PN?', a: 'Ações ON (Ordinárias, terminadas em 3) dão direito a voto em assembleias. Ações PN (Preferenciais, terminadas em 4) geralmente não dão voto, mas têm preferência no recebimento de dividendos. Para investidores individuais focados em dividendos, PN costuma ser a escolha. ITUB4 é PN, PETR4 é PN, VALE3 é exceção (ON). Para quem quer participar de decisões da empresa ou compra grande volume, ON pode fazer sentido.' },
  { q: 'Quantas ações devo ter na carteira?', a: 'Estudos mostram que 8-15 ações bem diversificadas (setores diferentes) eliminam a maior parte do risco não-sistemático. Menos de 5 ações = risco concentrado demais. Mais de 20 = difícil acompanhar e poucos ganhos adicionais de diversificação. Para iniciantes, começar com 5-8 blue chips de setores diferentes é um bom ponto de partida.' },
  { q: 'Quando é melhor fazer aporte único vs aportes mensais?', a: 'Se você tem um valor grande disponível, estatisticamente investir tudo imediatamente tende a render mais (70% das vezes o mercado sobe no longo prazo). Aportes mensais reduzem ansiedade, permitem comprar em diferentes momentos de preço (preço médio), facilitam disciplina e permitem começar mesmo sem muito capital. Uma estratégia mista é investir 50% imediatamente e o resto em aportes mensais.' },
  { q: 'O simulador considera custos e impostos?', a: 'O simulador não desconta corretagem, custódia ou imposto sobre ganho de capital (15% acima de R$ 20 mil/mês em vendas). Dividendos são isentos de IR para pessoa física, mas JCP tem 15% retido na fonte. Para resultados mais precisos, considere que seus ganhos reais serão cerca de 2-5% menores devido a esses custos, especialmente se você fizer muitas operações pequenas.' },
  { q: 'Devo investir em ações de alto dividend yield?', a: 'Não necessariamente. Dividend Yield alto pode indicar: 1) Empresa madura pagando bem os acionistas (bom), 2) Preço da ação caiu muito (cuidado), ou 3) Empresa distribuindo mais do que deveria. Avalie payout (% do lucro distribuído, ideal 40-60%), histórico de pagamentos consistentes, saúde financeira e potencial de crescimento. Empresas com DY médio mas crescimento forte podem ser melhores no longo prazo.' },
  { q: 'Ações ou FIIs, qual é melhor para dividendos?', a: 'Depende do objetivo. FIIs pagam dividendos mensais e maiores (DY de 8-12%), mas têm menor potencial de valorização. Ações pagam menos em dividendos (DY de 3-8%) mas podem valorizar mais no longo prazo. O ideal é ter ambos: FIIs para renda passiva mensal estável, ações para crescimento de capital e proteção contra inflação. Carteira balanceada pode ter 40-60% ações e 40-60% FIIs, dependendo do perfil.' },
  { q: 'Como escolher boas ações para investir?', a: 'Analise: 1) Fundamentos: lucro consistente, baixo endividamento, boa geração de caixa, 2) Dividendos: histórico de pagamentos, payout sustentável, 3) Setor: defensivos ou com boas perspectivas, 4) Preço: não pagar caro (P/L, P/VP razoáveis), 5) Gestão: empresa bem administrada, 6) Vantagem competitiva: diferenciação, marca forte. Use o simulador para ver como a ação performou no passado e leia análises na Aportou.' },
  { q: 'Qual o melhor período para simular?', a: 'Teste diferentes períodos. 5 anos mostra ciclos recentes. 10 anos inclui crises e recuperações. 15-20 anos mostra o verdadeiro poder do longo prazo, mas nem todas as ações têm histórico tão longo. Períodos que incluem crises (2008, 2015-2016, 2020) são especialmente educativos para entender volatilidade e recuperação. Pense sempre no longo prazo, ações são investimentos de 10+ anos.' },
  { q: 'Como funciona o reinvestimento automático de dividendos no simulador?', a: 'Cada vez que a ação simulada paga dividendo ou JCP, o simulador soma o valor recebido e usa para comprar mais ações no preço de mercado da data do pagamento (frações de ação são permitidas no cálculo). Isso reflete o comportamento real de quem usa DRIP (Dividend Reinvestment Plan). O efeito é exponencial: mais ações geram mais dividendos no próximo ciclo, e assim por diante.' },
  { q: 'Posso compartilhar uma simulação específica?', a: 'Sim. A URL da página guarda os parâmetros: https://aportou.com.br/calculadora/acoes?initial=10000&monthly=500&years=10&reinvest=1&tickers=ITUB4,VALE3 já abre o simulador preenchido e calcula automaticamente o histórico. Útil pra mandar para o cônjuge, planejador financeiro ou salvar a tese de carteira nos favoritos.' },
  { q: 'PETR4 ou VALE3: qual investir?', a: 'Ambas são gigantes commodities-exposure. PETR4 (Petrobras, óleo e gás) tem dividendos volúveis mas extraordinários em ciclos de alta. VALE3 (mineração de ferro) tem dividendos sazonais conforme preço de commodity. Ambas oferecem ~12-15% a.a. histórico em 10+ anos. Pra diversificar, prefira ter as DUAS em peso menor (10-15% cada) e adicionar bancos (ITUB4, BBAS3) e indústria (WEGE3) pra completar a carteira.' },
  { q: 'O que é estratégia Buy and Hold?', a: 'Buy and Hold significa "comprar e manter". A estratégia consiste em comprar ações de empresas sólidas e segurá-las por anos ou décadas, ignorando oscilações de curto prazo. Defendida por Warren Buffett. Funciona melhor com blue chips brasileiras (ITUB4, ITSA4, BBAS3, BBSE3, WEGE3, ABEV3). Vantagem: você aproveita 100% dos dividendos compostos e não cristaliza prejuízos em crises.' },
  { q: 'Como meu retorno se compara ao Ibovespa?', a: 'O Ibovespa rende historicamente ~14% a.a. nos últimos 30 anos. Use como benchmark: se sua carteira rende menos que o Ibovespa por 3+ anos consecutivos, vale revisar. Bater o índice consistentemente é difícil mesmo pra gestores profissionais (apenas ~30% conseguem em 10 anos). Se o objetivo é só acompanhar o índice, considere ETFs como BOVA11 — sem o trabalho de gerir papel a papel, mas com taxa de administração (0,54% a.a. no BOVA11).' },
]

// DONO DO CLUSTER (23/09/2026). Esta página é a dona ÚNICA de "calculadora de
// dividendos", "simulador de dividendos" e "simulador de ações". Não é
// escolha de gosto, é o que o Google já tinha decidido: de 04/05 a 12/07/2026
// ela ficava com ~99% das impressões nomeadas desse cluster, na posição ~6
// ("calculadora de dividendos": 2.219 impressões, 81 cliques), sem ter a
// palavra "calculadora de dividendos" em lugar nenhum. A dividend-yield nunca
// passou da posição ~45 nessas consultas. Em 18/07, 2,5 dias depois do
// cutover do Nu, esta página caiu pra 11–16 (hoje 22–26) e ninguém herdou o
// cluster. Em 03/08 (937e7ff) a dividend-yield se declarou "Calculadora de
// Dividendos" pra disputar o termo e ficou em 45–59: o sinal só se dividiu.
//
// O que foi alinhado no mesmo commit, pra que title, H1 e âncoras digam uma
// coisa só:
//  - aqui: title, H1, description, breadcrumb, 1º H2 e o nome do
//    WebApplication levam "simulador de ações e dividendos" / "calculadora de
//    dividendos";
//  - dividend-yield volta a ser "Calculadora de Dividend Yield" (o critério de
//    reversão escrito lá em 03/08 falhou: 3.694 impressões/tri contra a meta
//    de 6.000);
//  - âncoras "Simulador de ações" e "Simulador de dividendos" saem de /asset e
//    /dividendos pra cá (utils/simulador.ts: por fragmento, sem query); o
//    footer, o hub e o guia param de chamar a dividend-yield de "Dividendos".
//
// MEDIÇÃO, escrita antes do deploy: `node scripts/gsc-painel.mjs --desde
// <dia do deploy>`. Painel FIXO de 36 consultas × página com peso fixo (a
// posição média da página mente aqui: 75–87% das impressões do site são
// consultas anônimas). Lê a média das semanas 3 e 4 depois do deploy:
// SUCESSO se o grupo DIV voltar à posição fixa ≤ 10 com cobertura ≥ 40%, ou a
// 10 cliques/semana (base 23/09: posição 22–26, 0 clique; referência: 6,1 e
// 34/semana). Se o grupo SIM piorar mais de 3 posições, volte este title e o
// H1, mantendo as âncoras. Sem efeito não reverte a dividend-yield.
const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Simulador de Ações e Dividendos', path: '/calculadora/acoes' },
]
const veja = linksVejaTambem({ pagina: 'acoes' })

usePageSeo({
  title: 'Simulador de ações com dividendos reinvestidos',
  description:
    'Simule quanto PETR4, ITUB4, VALE3 e outras ações da B3 teriam rendido com dividendos reinvestidos, com o histórico real da B3. Grátis.',
  path: '/calculadora/acoes',
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `Simulador de Ações e Dividendos ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Simulador histórico de ações e dividendos',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description:
        'Simulador gratuito de investimento em ações com dados históricos reais da B3, incluindo dividendos, JCP e reinvestimento automático. Compara múltiplos ativos no mesmo gráfico e exporta histórico de proventos.',
      featureList: [
        'Dados históricos reais da B3 (preços ajustados)',
        'Reinvestimento automático de dividendos e JCP',
        'Simulação com múltiplos ativos simultâneos',
        'Comparação de ações vs FIIs no mesmo gráfico',
        'Histórico detalhado de proventos por data e tipo',
        'Aporte inicial + aporte mensal configuráveis',
        'Cálculo de preço médio e número de ações acumuladas',
        'Rentabilidade total e por ativo',
        'Deep-link compartilhável com tickers e inputs',
        'Cenários populares 1 clique (PETR4, ITUB4, blue chips)',
      ],
      about: [
        { '@type': 'Organization', name: 'B3', url: 'https://www.b3.com.br' },
        { '@type': 'Organization', name: 'CVM', url: 'https://www.gov.br/cvm' },
        { '@type': 'Organization', name: 'Banco Central do Brasil', url: 'https://www.bcb.gov.br' },
        { '@type': 'Organization', name: 'Receita Federal', url: 'https://www.gov.br/receitafederal' },
        { '@type': 'Organization', name: 'IBGE', url: 'https://www.ibge.gov.br' },
      ],
    },
    // FAQPage schema é emitido pelo <NuFaqAccordion> via useHead — fonte única.
  ],
})

// Site novo (07/12/2026, ZPrecoTeto/C5Calc): o resultado vai grande no topo azul,
// a conta encaixada na borda, a conversa logo abaixo; os textos longos em
// sanfonas fechadas com os mesmos H2 (o texto inteiro segue no HTML).
definePageMeta({ azul: true, conversaPropria: true })
</script>

<template>
  <div>
    <!-- ============ O resultado no azul, a conta encaixada e a conversa (CalcPaginaAzul, site novo 07/12/2026) ============ -->
    <!-- ============ Topo e conta na primeira tela (dono, 21/10/2026: "inspirado na Apple") ============ -->
    <!-- H1 = o nome da ferramenta, igual ao title e às âncoras (bloco DONO DO
         CLUSTER acima), por isso não vira pergunta como nas outras. Até 23/09
         era "Histórico real da B3 com Dividendos.", que não tinha nenhum dos
         termos que a página ranqueava; a frase desceu pra linha de apoio. -->
    <!-- ============ Simulador na frase ============ -->
    <CalcAcoesSimulator :trilha="trilha">
      <template #h1>Simulador de ações e dividendos</template>
      <template #apoio>Histórico real da B3: quanto teria rendido investir em qualquer ação ou FII, com dividendos e JCP reinvestidos.</template>
    </CalcAcoesSimulator>

    <div class="cpa-corpo">
    <!-- a seção de CTA logo depois da conta e das tags (dono, 21/10/2026) -->
      <CalcFaixaCta
      class="cpa-convite"
        compacta
        titulo="Veja como essa conta se adapta à sua vida."
        texto="Com a conta grátis da Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade."
        :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=calc-acoes' }"
        :secundario="{ label: 'Ver mais calculadoras', to: '/calculadoras' }"
      />
    <!-- ============ Cenários populares (deep-links, texto verbatim) ============ -->
      <CalcBand secao title="Cenários populares de simulação">
        <template #dek>
          <p>Veja na hora o histórico real dos cenários mais buscados, basta clicar e a simulação carrega já preenchida com tickers, aporte e período.</p>
        </template>
        <div class="sa__scenarios">
          <NuxtLink v-for="s in popularScenarios" :key="s.label" :to="s.to" class="sa__scenario">
            <span class="sa__scenario-label">{{ s.label }}</span>
            <span class="sa__scenario-sub">{{ s.sub }}</span>
          </NuxtLink>
        </div>
      </CalcBand>
      <div class="cpa-sanfonas">
      <!-- ============ Conteúdo educacional (texto verbatim, bandas do design) ============ -->
      <CalcSplit sanfona>
        <template #title>Calculadora de Dividendos e Investimento em Ações Online</template>
        <template #left>
          <h2 class="sa__sub">Como Funciona o Simulador de Ações</h2>
        </template>
        <div class="sa__prose">
          <!-- 1º parágrafo = lead de SEO que saiu do hero compacto (verbatim) -->
          <p>Este simulador mostra quanto você teria ganhado investindo em qualquer ação da B3 usando <strong>dados históricos reais</strong>, incluindo dividendos e JCP reinvestidos. Escolhe ticker(s), valor inicial, aporte mensal e período. Exemplo: R$ 10.000 + R$ 500/mês em ITUB4 nos últimos 10 anos, com dividendos reinvestidos, viraria R$ 280.000-320.000.</p>
          <p>Nosso simulador usa dados históricos reais da Bolsa de Valores brasileira (B3) para mostrar exatamente quanto você teria ganho (ou perdido) investindo em ações específicas. Diferente de calculadoras genéricas que usam taxas fixas, aqui você vê o resultado real, com todas as oscilações do mercado.</p>
          <p>O simulador considera preços históricos de fechamento, dividendos pagos, juros sobre capital próprio (JCP) e permite reinvestimento automático de proventos - exatamente como acontece na realidade com muitos investidores.</p>
        </div>
      </CalcSplit>
      <CalcBand sanfona title-tag="h3" title="Por que Simular Investimentos em Ações?">
        <div class="sa__tiles">
          <div v-for="c in whyCards" :key="c.title" class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">{{ c.title }}</h4>
            <p class="sa__card-p">{{ c.body }}</p>
          </div>
        </div>
      </CalcBand>
      <!-- ============ Como usar (anatomia EXATA do design: banda creme + card branco de steps) ============ -->
      <CalcBand sanfona title="Como Usar o Simulador">
        <div class="sa__band-body"><CalcSteps :steps="howToSteps" /></div>
      </CalcBand>
      <!-- ============ O poder dos dividendos (texto verbatim, bandas do design) ============ -->
      <CalcSplit sanfona>
        <template #title>O Poder dos Dividendos</template>
        <div class="sa__prose">
          <p>Dividendos são parcelas do lucro que as empresas distribuem aos acionistas. No Brasil, eles são isentos de imposto de renda para pessoa física, tornando-os ainda mais atrativos.</p>
        </div>
      </CalcSplit>
      <CalcBand sanfona title-tag="h3" title="Tipos de Proventos">
        <div class="sa__tiles">
          <div v-for="c in proventoCards" :key="c.title" class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">{{ c.title }}</h4>
            <p class="sa__card-p">{{ c.body }}</p>
          </div>
        </div>
      </CalcBand>
      <CalcBand sanfona title-tag="h3" title="Reinvestimento vs Saque">
        <div class="sa__ex-grid">
          <div class="sa__tile sa__tile--positive">
            <h4 class="sa__h4 sa__h4--positive">Reinvestindo Dividendos</h4>
            <p class="sa__card-p">
              Você compra mais ações com os dividendos recebidos, acelerando o crescimento exponencial.
            </p>
            <div class="sa__result-box">
              <p class="sa__result-note">Exemplo: R$ 10.000 em ITUB4 por 10 anos</p>
              <p class="sa__result-main">Com reinvestimento: R$ 45.000</p>
              <p class="sa__result-note">Rentabilidade: 350%</p>
            </div>
          </div>
          <div class="sa__tile">
            <h4 class="sa__h4">Sacando Dividendos</h4>
            <p class="sa__card-p">
              Você usa os dividendos para renda passiva, mas perde o efeito composto.
            </p>
            <div class="sa__result-box">
              <p class="sa__result-note">Exemplo: R$ 10.000 em ITUB4 por 10 anos</p>
              <p class="sa__result-main">Sem reinvestimento: R$ 28.000</p>
              <p class="sa__result-note">Rentabilidade: 180%</p>
            </div>
          </div>
        </div>
        <p class="sa__small sa__small--center">
          *Valores ilustrativos. Reinvestir dividendos pode praticamente dobrar seu patrimônio no longo prazo!
        </p>
        <p class="sa__ex-note">
          Compare sempre com o Ibovespa: o índice reúne ~80 ações mais negociadas da B3 e serve como benchmark do mercado brasileiro. Histórico ~14% a.a. nos últimos 30 anos. Ações que rendem MENOS que o Ibovespa por longos períodos sinalizam underperformance, considere rebalancear.
        </p>
      </CalcBand>
      <!-- ============ Exemplos de simulações (texto verbatim, banda creme + cards brancos) ============ -->
      <CalcBand sanfona title="Exemplos de Simulações">
        <div class="sa__ex-grid">
          <div v-for="ex in exampleCards" :key="ex.heading">
            <h3 class="sa__ex-title">{{ ex.heading }}</h3>
            <div class="sa__ex-card">
              <h4 class="sa__h4">Cenário</h4>
              <ul class="sa__list">
                <li v-for="line in ex.scenario" :key="line">{{ line }}</li>
              </ul>
              <div class="sa__result-box" :class="{ 'sa__result-box--negative': ex.negative }">
                <p class="sa__result-main">{{ ex.result }}</p>
                <p class="sa__result-note">{{ ex.sub }}</p>
                <p class="sa__result-note sa__result-note--spaced">{{ ex.note }}</p>
              </div>
            </div>
          </div>
        </div>
        <p class="sa__small sa__small--center">
          *Estes são exemplos ilustrativos. Use o simulador para ver resultados precisos com dados reais!
        </p>
      </CalcBand>
      <!-- ============ Comparativo PETR4 vs VALE3 (split: título gigante + tiles) ============ -->
      <CalcSplit sanfona>
        <template #title>Comparativo: PETR4 vs VALE3 (10 anos)</template>
        <template #dek>
          <p>PETR4 e VALE3 são os dois pesos-pesados de commodities da B3 e disputam o topo do ranking de pagadoras de dividendos. Ver lado a lado ajuda a entender o trade-off entre as duas teses:</p>
        </template>
        <div class="sa__tiles sa__tiles--two">
          <div class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">PETR4, Petrobras</h4>
            <p class="sa__card-p">
              Setor de óleo e gás. Pagou dividendos extraordinários em 2022-2024 (Dividend Yield de 30%+ em alguns anos). Forte volatilidade, sensível a preço do petróleo, câmbio e política de preços. Histórico 10 anos: ~150% de retorno bruto + dividendos.
            </p>
          </div>
          <div class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">VALE3, Vale</h4>
            <p class="sa__card-p">
              Setor de mineração de ferro. Dividendos sazonais conforme o preço da commodity, exporta majoritariamente pra China. Volátil. Histórico 10 anos: ~120% de retorno bruto + dividendos.
            </p>
          </div>
        </div>
        <div class="sa__prose sa__prose--gap">
          <p>Conclusão: ambas têm forte exposição a commodities. Ter VALE3 + PETR4 não dilui muito o risco setorial, as duas reagem juntas a ciclos globais. Pra balancear, combine com bancos (ITUB4, BBAS3) e bens industriais (WEGE3), que têm dinâmicas mais descorrelacionadas e dão mais previsibilidade ao portfólio.</p>
        </div>
      </CalcSplit>
      <!-- ============ Diversificação (banda com título centrado + CalcTableCard) ============ -->
      <CalcBand sanfona title="Diversificação de Carteira">
        <template #dek>
          <p>Uma das maiores vantagens do simulador é poder testar carteiras diversificadas. Ao invés de simular uma única ação, adicione 5-10 ativos diferentes e veja como a diversificação reduz volatilidade.</p>
        </template>
        <h3 class="sa__ex-title sa__ex-title--center">Exemplo de Carteira Diversificada</h3>
        <div class="sa__band-body">
          <CalcTableCard alinhar-numeros
            tone="cream"
            :columns="['Ticker', 'Empresa', 'Setor', 'Peso']"
            :rows="portfolioRows"
            :accent-col="3"
            note="Esta carteira diversifica entre setores (bancos, mineração, petróleo, industriais) reduzindo risco específico."
          />
        </div>
      </CalcBand>
      </div>
    <!-- ============ FAQ (anatomia EXATA do design: banda creme, cards brancos, pill IA) ============ -->
      <CalcPerguntas :items="faqItems">
        <template #titulo>Perguntas Frequentes</template>
      </CalcPerguntas>
      <div class="cpa-sanfonas">
      <!-- ============ Buy and Hold (split: título gigante + tiles + prosa) ============ -->
      <CalcSplit sanfona>
        <template #title>Estratégia Buy and Hold: Comprar e Manter</template>
        <template #dek>
          <p>Buy and Hold significa "comprar e manter": adquirir ações de empresas sólidas e segurar por décadas, ignorando oscilações de curto prazo. É a estratégia defendida por Warren Buffett e Charlie Munger, e historicamente entrega retornos próximos do índice de referência sem o stress de tentar acertar timing.</p>
        </template>
        <div class="sa__tiles sa__tiles--two">
          <div class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">Vantagens</h4>
            <p class="sa__card-p">
              Zero stress de timing de mercado. Aproveita a isenção de IR de R$ 20 mil/mês em vendas pequenas. Dividendos compostos crescem ano a ano. Custos de corretagem mínimos por baixo giro.
            </p>
          </div>
          <div class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">Desvantagens</h4>
            <p class="sa__card-p">
              Precisa estômago pra crises (-30%, -50% acontecem em ciclos). Empresas que pareciam sólidas podem deteriorar (Eternit, OGX, Eletrobras). Não funciona pra dinheiro de curto prazo.
            </p>
          </div>
        </div>
        <div class="sa__prose sa__prose--gap">
          <p>Como aplicar na prática: monte uma carteira com 5-10 ações de qualidade (blue chips ITUB4, ITSA4, BBAS3, BBSE3, WEGE3, ABEV3 são clássicas), mantenha aporte mensal automático, NÃO venda em crises (cristaliza prejuízo), e rebalanceie 1x por ano pra manter os pesos próximos do plano.</p>
        </div>
      </CalcSplit>
      <!-- ============ Dicas (texto verbatim) ============ -->
      <CalcBand sanfona title="Dicas para Investir em Ações">
        <div class="sa__tiles">
          <div v-for="c in tipCards" :key="c.title" class="sa__tile">
            <h4 class="sa__h4 sa__h4--accent">{{ c.title }}</h4>
            <p class="sa__card-p">{{ c.body }}</p>
          </div>
        </div>
      </CalcBand>
      <!-- ============ Termos do glossário (link interno — ver o cabeçalho de
           CalcGlossaryLinks.vue pro número que motivou) ============ -->
      <CalcBand sanfona title="Termos usados neste cálculo">
        <template #dek>
          <p>Os conceitos que aparecem na simulação, cada um com a definição completa.</p>
        </template>
        <div class="sa__band-body">
          <CalcGlossaryLinks :slugs="['acoes-on-pn', 'dividendos', 'jscp', 'bonificacao', 'buy-and-hold', 'diversificacao', 'blue-chips', 'small-caps']" />
        </div>
      </CalcBand>
      </div>
    <!-- ============ Rankings + outras ferramentas + CTA ============ -->
      <CalcBand secao class="cpa-fim" title="Rankings Relacionados">
        <template #dek>
          <p>Explore listas atualizadas diariamente com os melhores ativos da B3 para complementar sua análise.</p>
        </template>
        <div class="sa__grid-cards">
          <NuxtLink v-for="r in relatedRankings" :key="r.to" :to="r.to" class="sa__card-link">
            <h3 class="sa__card-link-title">{{ r.title }}</h3>
            <p class="sa__card-p">{{ r.sub }}</p>
          </NuxtLink>
        </div>
      </CalcBand>
      <CalcBand secao class="cpa-fim" title="Outras Ferramentas">
        <div class="sa__grid-cards">
          <NuxtLink to="/calculadora/juros-compostos" class="sa__card-link">
            <h3 class="sa__card-link-title">Calculadora de Juros Compostos</h3>
            <p class="sa__card-p">Simule investimentos com taxas fixas</p>
          </NuxtLink>
          <NuxtLink to="/calculadora/planejamento" class="sa__card-link">
            <h3 class="sa__card-link-title">Planejamento Patrimonial</h3>
            <p class="sa__card-p">Crie estratégia para suas metas</p>
          </NuxtLink>
        </div>
      </CalcBand>
      <NuVejaTambem class="cpa-fim" :links="veja" />
    <!-- a faixa azul de ponta a ponta, fora da última faixa de texto (dono, 21/10/2026) -->
      <CalcFaixaCta
      class="cpa-final"
        titulo="Descubra as melhores ações para investir"
        texto="Use a Aportou para analisar ações em tempo real, tirar dúvidas com a IA e acompanhar sua carteira."
        :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=calc-acoes' }"
        :secundario="{ label: 'Ver ações em alta', to: '/' }"
      />

      <!-- o pé: o eyebrow antigo, os chips e a data (texto de sempre) -->
      <footer class="cpa-pe">
        <CalcMetaStrip
          label="Simulador · Ações e Dividendos"
          :chips="['100% gratuito', 'Cálculo instantâneo', 'Dados reais da B3', 'Dividendos e JCP reinvestidos']"
          :updated="lastUpdatedText"
        />
      </footer>
    </div>
  </div>
</template>

<style scoped>
/* ——— tipografia compartilhada (mesmos valores do exemplar jc__) ——— */
.sa__h4 { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
/* robustez (11/11/2026): título de cartão que não é link fica em carvão (azul é o que se clica ou se mexe) */
.sa__h4--accent { color: var(--nu-ink); }
.sa__h4--positive { color: var(--nu-green-text); }
.sa__small { margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.sa__small--center { margin: 22px auto 0; max-width: 680px; text-align: center; }

/* ——— prosa da coluna direita (bandas split do design) ——— */
.sa__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  line-height: 1.7;
}
.sa__prose p:last-child { margin-bottom: 0; }
.sa__prose strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.sa__prose--gap { margin-top: 22px; }

/* ——— sub-heading dentro da coluna esquerda do split ——— */
.sa__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }

/* ——— corpo de banda centrada (card 1080 do design) ——— */
.sa__band-body { margin-top: clamp(30px, 4vw, 48px); }
.sa__ex-title--center + .sa__band-body { margin-top: 20px; }

/* ——— cenários populares ——— */
.sa__scenarios {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.sa__scenario {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-tile); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 3px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.sa__scenario:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.sa__scenario:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.sa__scenario:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.sa__scenario-label { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.sa__scenario-sub { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— tiles (grid de cards pequenos, mesma família do hub) ——— */
.sa__tiles {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.sa__tiles--two {
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  max-width: none; margin-top: 0;
}
.sa__tile { background: var(--nu-cream); border-radius: var(--nu-r-panel); padding: 24px; }
.cbd--cream .sa__tile { background: var(--nu-white); }
.sa__tile--positive { background: color-mix(in srgb, var(--nu-green-bg) 45%, var(--nu-white)); }
.sa__card-p { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.6; }
.sa__list { margin: 8px 0 0; padding-left: 18px; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.7; }
.sa__result-box { background: var(--nu-blue-tint); border-radius: var(--nu-r-input); padding: 14px 16px; margin-top: 14px; }
.sa__result-box--negative { background: var(--nu-red-tint); }
.sa__result-main { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.sa__result-note { margin: 4px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }
.sa__result-note:first-child { margin-top: 0; }
.sa__result-note--spaced { margin-top: 8px; }

/* ——— exemplos práticos (cards brancos na banda creme) ——— */
.sa__ex-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  gap: 18px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
.sa__ex-title { margin: 0 0 14px; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }
.sa__ex-title--center { text-align: center; margin: clamp(36px, 5vw, 56px) 0 0; }
.sa__ex-card { background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 26px; }
.sa__ex-note {
  margin: 22px auto 0; max-width: 680px; text-align: center;
  color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6;
}

/* ——— cards-link (rankings / outras ferramentas) ——— */
.sa__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(30px, 4vw, 48px);
  max-width: 980px; margin-left: auto; margin-right: auto;
}
.sa__card-link {
  background: var(--nu-cream); box-shadow: var(--nu-shadow-quente); border-radius: var(--nu-r-panel); padding: 26px;
  display: flex; flex-direction: column; gap: 6px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.cbd--cream .sa__card-link { background: var(--nu-white); }
.sa__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.sa__card-link:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.sa__card-link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.sa__card-link-title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.2px; }

</style>
