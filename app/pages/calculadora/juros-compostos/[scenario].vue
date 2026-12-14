<script setup lang="ts">
// /calculadora/juros-compostos/[scenario] — landing pages long-tail (PR10).
// Porte verbatim dos 4 cenários da página antiga
// (Frontend/app/pages/calculadora/juros-compostos/[scenario].vue): h1,
// answer-first, blocos educacionais, FAQ e related — mesma ordem de tags.
// Visual Nu (hero creme + calculadora do design pré-preenchida via seed,
// sem redirect de query como no app antigo). Path antigo mantido (URL equity).

interface ScenarioFaq { q: string; a: string; link?: { texto: string; to: string } }
interface ScenarioBadge { label: string; color?: string }
interface ScenarioBlock { h3: string; paragraphs: string[] }
interface ScenarioConfig {
  h1: string
  title: string
  metaDescription: string
  answerFirst: string
  preview: string
  badges: ScenarioBadge[]
  inputs: { initial: number; monthly: number; rate: number; years: number }
  eduH2: string
  eduBlocks: ScenarioBlock[]
  faq: ScenarioFaq[]
  related: string[]
}

const baseBadges: ScenarioBadge[] = [
  { label: '100% gratuito', color: 'var(--nu-green)' },
  { label: 'Cálculo instantâneo' },
  { label: 'Gráfico mês a mês' },
  { label: 'Link compartilhável' },
]

// 10/12/2026: os números conferidos contra a função da calculadora
// (utils/juros-compostos.ts; tests/juros-compostos.test.ts confere cada um).
// Estavam errados: o R$ 500/mês em 20 e 30 anos (R$ 410 mil e R$ 1,12 milhão),
// o R$ 1.000/mês em 20 e 30 anos (R$ 820 mil e R$ 2,24 milhões), os aportes para
// R$ 1 milhão (R$ 1.300 em 20 anos não chega lá; R$ 11.500 a 12% em 5 anos) e
// para R$ 100 mil (R$ 1.280 em 5 anos não chega lá). Saíram as carteiras
// sugeridas, os tickers, a "regra dos 4%" e as taxas atribuídas a produto
// (regra do dono: nada de recomendação nem número sem fonte). A taxa de 10,5%
// ao ano é um exemplo, dito assim no texto.
const scenarios: Record<string, ScenarioConfig> = {
  '500-reais-por-mes': {
    h1: 'Quanto Rende R$ 500 por Mês em Juros Compostos?',
    title: 'Quanto Rende R$ 500 por Mês em 20 Anos?',
    metaDescription: 'R$ 500 por mês a 10,5% ao ano viram R$ 380.976 em 20 anos e R$ 1,14 milhão em 30 anos. Veja a tabela ano a ano e simule com a sua taxa.',
    answerFirst:
      'R$ 500 por mês a 10,5% ao ano viram R$ 380.976 em 20 anos: R$ 120.000 investidos e R$ 260.976 de juros. Em 30 anos, R$ 1.136.577. A taxa é um exemplo; troque pela sua na conta abaixo.',
    preview: 'R$ 500/mês a 10,5% ao ano viram R$ 380.976 em 20 anos.',
    badges: baseBadges,
    inputs: { initial: 0, monthly: 500, rate: 10.5, years: 20 },
    eduH2: 'Investir R$ 500 por mês: a conta em cada prazo',
    eduBlocks: [
      {
        h3: 'O que acontece com R$ 500 por mês em 5, 10, 20 e 30 anos',
        paragraphs: [
          'A 10,5% ao ano, com o aporte no fim de cada mês: R$ 38.745 em 5 anos, R$ 102.576 em 10 anos, R$ 380.976 em 20 anos e R$ 1.136.577 em 30 anos. Do 10º ao 30º ano o prazo triplica e o valor final fica 11 vezes maior.',
          'É o efeito dos juros compostos: os juros de cada mês entram no saldo e passam a render junto. Em 5 anos os juros são 23% do total; em 30 anos, 84%.',
        ],
      },
      {
        h3: 'Como a taxa e o prazo mudam o resultado',
        paragraphs: [
          'A taxa de 10,5% ao ano é só um exemplo. Na calculadora acima você informa a taxa da aplicação que quer simular, ao ano ou ao mês, e o prazo, em anos ou meses. O resultado é bruto, antes do imposto de renda.',
          'Em Ajustes, a inflação mostra quanto o total vale em dinheiro de hoje, e a correção do aporte sobe os R$ 500 pela inflação uma vez por ano.',
        ],
      },
    ],
    faq: [
      { q: 'Quanto rende R$ 500 por mês em 5 anos?', a: 'A 10,5% ao ano, R$ 500 por mês durante 5 anos viram R$ 38.745: R$ 30.000 investidos e R$ 8.745 de juros. Em prazo curto, a maior parte do total ainda é o que você guardou.' },
      { q: 'Quanto rende R$ 500 por mês em 10 anos?', a: 'A 10,5% ao ano, R$ 500 por mês durante 10 anos viram R$ 102.576: R$ 60.000 investidos e R$ 42.576 de juros. Os juros já somam 71% do que foi investido.' },
      { q: 'Quanto rende R$ 500 por mês em 20 anos?', a: 'A 10,5% ao ano, R$ 500 por mês durante 20 anos viram R$ 380.976: R$ 120.000 investidos e R$ 260.976 de juros, mais que o dobro do que foi guardado.' },
      { q: 'Quanto rende R$ 500 por mês em 30 anos?', a: 'A 10,5% ao ano, R$ 500 por mês durante 30 anos viram R$ 1.136.577: R$ 180.000 investidos e R$ 956.577 de juros sobre juros.' },
      { q: 'É melhor R$ 500 por mês ou R$ 6 mil de uma vez por ano?', a: 'Com a mesma taxa, o mensal termina com mais, porque cada parcela começa a render antes. Comparando R$ 500 no fim de cada mês com R$ 6.000 no fim de cada ano, a 10,5% ao ano por 20 anos, o mensal chega a R$ 380.976 e o anual a R$ 363.785: 4,7% a mais.' },
    ],
    related: ['1000-reais-por-mes', 'aposentar-com-1-milhao', '100-mil-em-5-anos'],
  },

  '1000-reais-por-mes': {
    h1: 'Quanto Rende R$ 1.000 por Mês em Juros Compostos?',
    title: 'Quanto Rende R$ 1.000 por Mês em 20 Anos?',
    metaDescription: 'R$ 1.000 por mês a 10,5% ao ano viram R$ 761.953 em 20 anos e R$ 2,27 milhões em 30 anos. Veja a tabela ano a ano e simule com a sua taxa.',
    answerFirst:
      'R$ 1.000 por mês a 10,5% ao ano viram R$ 761.953 em 20 anos: R$ 240.000 investidos e R$ 521.953 de juros. Em 30 anos, R$ 2.273.154. A taxa é um exemplo; troque pela sua na conta abaixo.',
    preview: 'R$ 1.000/mês a 10,5% ao ano viram R$ 761.953 em 20 anos.',
    badges: baseBadges,
    inputs: { initial: 0, monthly: 1000, rate: 10.5, years: 20 },
    eduH2: 'Investir R$ 1.000 por mês: a conta em cada prazo',
    eduBlocks: [
      {
        h3: 'R$ 1.000 por mês em 10, 20 e 30 anos',
        paragraphs: [
          'A 10,5% ao ano, com o aporte no fim de cada mês: R$ 205.152 em 10 anos, R$ 761.953 em 20 anos e R$ 2.273.154 em 30 anos. Em 20 anos, os juros são 68,5% do total.',
          'O resultado é exatamente o dobro do de R$ 500 por mês, porque a conta é proporcional ao aporte. O que muda a curva é o prazo: de 20 para 30 anos, o valor final quase triplica.',
        ],
      },
      {
        h3: 'Em quanto tempo R$ 1.000 por mês chegam a R$ 1 milhão',
        paragraphs: [
          'A 10,5% ao ano, R$ 1.000 por mês passam de R$ 1 milhão no 269º mês, com 22 anos e 5 meses. A 12% ao ano, no 249º mês, com 20 anos e 9 meses.',
          'Para chegar a R$ 1 milhão em 20 anos a 10,5% ao ano, o aporte precisa ser de R$ 1.313 por mês. A taxa é um exemplo: na calculadora acima você usa a sua, e o resultado é bruto, antes do imposto de renda.',
        ],
      },
    ],
    faq: [
      { q: 'Quanto rende R$ 1.000 por mês em 10 anos?', a: 'A 10,5% ao ano, R$ 1.000 por mês durante 10 anos viram R$ 205.152: R$ 120.000 investidos e R$ 85.152 de juros.' },
      { q: 'Quanto rende R$ 1.000 por mês em 20 anos?', a: 'A 10,5% ao ano, R$ 1.000 por mês durante 20 anos viram R$ 761.953: R$ 240.000 investidos e R$ 521.953 de juros, 68,5% do total.' },
      { q: 'Quanto rende R$ 1.000 por mês em 30 anos?', a: 'A 10,5% ao ano, R$ 1.000 por mês durante 30 anos viram R$ 2.273.154: R$ 360.000 investidos e R$ 1.913.154 de juros. Para saber quanto juntar para parar de trabalhar, use a calculadora de aposentadoria.', link: { texto: 'calculadora de aposentadoria', to: '/calculadora/aposentadoria' } },
      { q: 'Em quantos anos R$ 1.000 por mês vira R$ 1 milhão?', a: 'A 10,5% ao ano, em 22 anos e 5 meses (269 meses). A 12% ao ano, em 20 anos e 9 meses (249 meses). Para chegar em 20 anos a 10,5% ao ano, o aporte precisa ser de R$ 1.313 por mês.' },
      { q: 'É melhor R$ 1.000 por mês ou R$ 12 mil no fim do ano?', a: 'Com a mesma taxa, o mensal termina com mais, porque cada parcela começa a render antes. A 10,5% ao ano por 20 anos, R$ 1.000 no fim de cada mês chegam a R$ 761.953 e R$ 12.000 no fim de cada ano a R$ 727.570: R$ 34.383 a mais, ou 4,7%.' },
    ],
    related: ['500-reais-por-mes', 'aposentar-com-1-milhao', 'dobrar-dinheiro-regra-72'],
  },

  'aposentar-com-1-milhao': {
    h1: 'Como Juntar R$ 1 Milhão Investindo por Mês',
    title: 'Como Juntar R$ 1 Milhão Investindo Mensalmente',
    metaDescription: 'Para juntar R$ 1 milhão em 20 anos a 10,5% ao ano, são R$ 1.313 por mês. Em 30 anos, R$ 440 por mês. Veja o aporte de cada prazo e simule.',
    answerFirst:
      'Para juntar R$ 1 milhão em 20 anos a 10,5% ao ano, você precisa de R$ 1.313 por mês. Em 30 anos, R$ 440 por mês; em 10 anos, R$ 4.875. A taxa é um exemplo; ajuste a taxa e o prazo na conta abaixo.',
    preview: 'R$ 1 milhão em 20 anos pede R$ 1.313/mês a 10,5% ao ano.',
    badges: baseBadges,
    inputs: { initial: 0, monthly: 1313, rate: 10.5, years: 20 },
    eduH2: 'Juntar R$ 1 milhão: aporte e prazo',
    eduBlocks: [
      {
        h3: 'O aporte mensal para R$ 1 milhão em cada prazo',
        paragraphs: [
          'A 10,5% ao ano, com o aporte no fim de cada mês: R$ 12.905 por mês em 5 anos, R$ 4.875 em 10 anos, R$ 2.407 em 15 anos, R$ 1.313 em 20 anos, R$ 751 em 25 anos e R$ 440 em 30 anos.',
          'Quanto mais longo o prazo, maior a parte que vem dos juros. Em 10 anos, os juros são 41,5% do milhão; em 20 anos, 68,5%; em 30 anos, 84%: R$ 158.400 investidos e R$ 841.788 de juros.',
        ],
      },
      {
        h3: 'Como usar a conta para a sua meta',
        paragraphs: [
          'A taxa de 10,5% ao ano é um exemplo. Troque pela taxa que você quer simular e veja o resultado na hora. O valor é bruto, antes do imposto de renda, e em reais de daqui a 20 anos: em Ajustes, a inflação mostra quanto ele vale em dinheiro de hoje.',
          'Para começar pela meta e chegar ao aporte, use a calculadora de quanto investir por mês. Para pensar na aposentadoria inteira, a calculadora de aposentadoria.',
        ],
      },
    ],
    faq: [
      { q: 'Quanto preciso investir por mês para juntar R$ 1 milhão em 10 anos?', a: 'A 10,5% ao ano, R$ 4.875 por mês. São R$ 585.000 investidos e R$ 415.118 de juros.' },
      { q: 'Quanto preciso investir por mês para juntar R$ 1 milhão em 20 anos?', a: 'A 10,5% ao ano, R$ 1.313 por mês. São R$ 315.120 investidos e R$ 685.324 de juros, 68,5% do total.' },
      { q: 'Quanto preciso investir por mês para juntar R$ 1 milhão em 30 anos?', a: 'A 10,5% ao ano, R$ 440 por mês. São R$ 158.400 investidos e R$ 841.788 de juros, 84% do total.' },
      { q: 'Tem como juntar R$ 1 milhão em 5 anos?', a: 'A conta fecha com R$ 12.905 por mês a 10,5% ao ano, ou R$ 12.447 por mês a 12% ao ano. Em 5 anos, mais de três quartos do milhão são o que você guarda; os juros pesam pouco em prazo curto.' },
      { q: 'Como saber quanto investir por mês para a minha meta?', a: 'Use a calculadora de quanto investir por mês: você informa a meta, o prazo e a taxa, e ela mostra o aporte. Nesta página, mude o aporte e o prazo até o valor final chegar à meta.', link: { texto: 'calculadora de quanto investir por mês', to: '/calculadora/quanto-investir' } },
    ],
    related: ['1000-reais-por-mes', '500-reais-por-mes', '100-mil-em-5-anos'],
  },

  '100-mil-em-5-anos': {
    h1: 'Como Juntar R$ 100 Mil em 5 Anos?',
    title: 'Como Juntar R$ 100 Mil em 5 Anos Investindo',
    metaDescription: 'Para juntar R$ 100 mil em 5 anos a 10,5% ao ano, são R$ 1.291 por mês: R$ 77.460 investidos e R$ 22.580 de juros. Simule com a sua taxa.',
    answerFirst:
      'Para juntar R$ 100 mil em 5 anos a 10,5% ao ano, você precisa de R$ 1.291 por mês: R$ 77.460 investidos e R$ 22.580 de juros. A taxa é um exemplo; ajuste a taxa e o prazo na conta abaixo.',
    preview: 'R$ 100 mil em 5 anos pede R$ 1.291/mês a 10,5% ao ano.',
    badges: baseBadges,
    inputs: { initial: 0, monthly: 1291, rate: 10.5, years: 5 },
    eduH2: 'R$ 100 mil em 5 anos: a conta de curto prazo',
    eduBlocks: [
      {
        h3: 'Em prazo curto, o aporte pesa mais que os juros',
        paragraphs: [
          'Em 5 anos a 10,5% ao ano, dos R$ 100 mil finais, R$ 77.460 são o que você guarda e R$ 22.580 são juros, 23% do total. Em 10 anos, os juros já seriam 41,5%.',
          'Por isso, numa meta curta, o que mais muda o resultado é o valor guardado por mês e a regularidade. Esticar o prazo de 5 para 10 anos reduz o aporte de R$ 1.291 para R$ 488.',
        ],
      },
      {
        h3: 'Como ajustar a conta',
        paragraphs: [
          'A taxa de 10,5% ao ano é um exemplo. Troque pela taxa da aplicação que você quer simular, ao ano ou ao mês. Com o prazo em meses (em Ajustes), a tabela mostra a conta mês a mês até 24 meses.',
          'O resultado é bruto, antes do imposto de renda. Para comparar CDB, LCI e LCA já com o imposto, use a calculadora de CDB, LCI e LCA.',
        ],
      },
    ],
    faq: [
      { q: 'Quanto preciso poupar por mês para juntar R$ 100 mil em 3 anos?', a: 'A 10,5% ao ano, R$ 2.393 por mês: R$ 86.148 investidos e R$ 13.876 de juros. Em 3 anos, quase todo o valor vem do que você guarda.' },
      { q: 'Quanto preciso poupar por mês para juntar R$ 100 mil em 5 anos?', a: 'A 10,5% ao ano, R$ 1.291 por mês: R$ 77.460 investidos e R$ 22.580 de juros.' },
      { q: 'Quanto preciso poupar por mês para juntar R$ 100 mil em 10 anos?', a: 'A 10,5% ao ano, R$ 488 por mês: R$ 58.560 investidos e R$ 41.554 de juros. Dobrar o prazo de 5 para 10 anos reduz o aporte em 62%.' },
      { q: 'Quanto o imposto de renda tira de R$ 100 mil em 5 anos?', a: 'A calculadora mostra o valor bruto. No CDB e no Tesouro Direto, o imposto de renda incide sobre o rendimento pela tabela regressiva, de 22,5% (até 180 dias) a 15% (depois de 720 dias). LCI e LCA são isentas de imposto de renda para pessoa física hoje. A calculadora de CDB, LCI e LCA faz a conta com o imposto.', link: { texto: 'calculadora de CDB, LCI e LCA', to: '/calculadora/cdb' } },
      { q: 'Como calcular o aporte para outra meta?', a: 'Use a calculadora de quanto investir por mês: informe a meta, o prazo e a taxa, e ela mostra o aporte. Nesta página, mude o aporte até o valor final chegar à meta.', link: { texto: 'calculadora de quanto investir por mês', to: '/calculadora/quanto-investir' } },
    ],
    related: ['500-reais-por-mes', '1000-reais-por-mes', 'aposentar-com-1-milhao'],
  },

  'dobrar-dinheiro-regra-72': {
    h1: 'Em Quantos Anos Meu Dinheiro Dobra? (Regra de 72)',
    title: 'Regra de 72: Em Quantos Anos Meu Dinheiro Dobra?',
    metaDescription: 'Pela regra do 72, divida 72 pela taxa anual: a 10% ao ano, o dinheiro dobra em cerca de 7,2 anos (7,27 na conta exata). Simule com a sua taxa.',
    answerFirst:
      'A 10% ao ano, o dinheiro dobra em cerca de 7,2 anos: é 72 dividido pela taxa, a regra do 72. A conta exata dá 7,27 anos. A 6% ao ano, 12 anos; a 12%, 6. A conta abaixo mostra R$ 10.000 sem aporte a 10% ao ano por 8 anos: R$ 21.436.',
    preview: 'A 10% ao ano, o dinheiro dobra em cerca de 7,2 anos.',
    badges: baseBadges,
    inputs: { initial: 10000, monthly: 0, rate: 10, years: 8 },
    eduH2: 'Regra de 72: o atalho dos juros compostos',
    eduBlocks: [
      {
        h3: 'De onde vem e quando acerta',
        paragraphs: [
          'A conta exata para dobrar um valor é ln 2 ÷ ln(1 + taxa), o que dá 7,27 anos a 10% ao ano. A regra troca isso por 72 ÷ taxa, que dá 7,2 e cabe na cabeça. Ela aparece já em 1494, na Summa de Luca Pacioli.',
          'A regra acerta mais perto de 8% ao ano (9 anos na regra, 9,01 na conta exata). Em taxas baixas, 70 aproxima melhor; em taxas altas, 76.',
        ],
      },
      {
        h3: 'A regra serve também para a inflação',
        paragraphs: [
          'Com inflação de 4,5% ao ano, o poder de compra cai pela metade em cerca de 16 anos (72 ÷ 4,5). Um rendimento de 8% ao ano com inflação de 4,5% dá um ganho real de cerca de 3,35% ao ano, que dobra o poder de compra em cerca de 21 anos, e não em 9.',
          'Na calculadora acima, a inflação em Ajustes mostra o valor final em dinheiro de hoje.',
        ],
      },
    ],
    faq: [
      { q: 'Em quantos anos meu dinheiro dobra a 6% ao ano?', a: 'Pela regra do 72: 72 ÷ 6 = 12 anos. A conta exata dá 11,9 anos. R$ 100 mil viram R$ 200 mil em cerca de 12 anos e R$ 400 mil em cerca de 24.' },
      { q: 'Em quantos anos meu dinheiro dobra a 10% ao ano?', a: 'Pela regra do 72: 72 ÷ 10 = 7,2 anos. A conta exata dá 7,27 anos. R$ 10 mil viram R$ 20 mil em cerca de 7 anos e R$ 40 mil em cerca de 14,5.' },
      { q: 'Em quantos anos meu dinheiro dobra a 12% ao ano?', a: 'Pela regra do 72: 72 ÷ 12 = 6 anos. A conta exata dá 6,12 anos. R$ 50 mil viram R$ 100 mil em cerca de 6 anos e R$ 200 mil em cerca de 12.' },
      { q: 'A regra de 72 funciona com inflação?', a: 'Sim. Com inflação de 4,5% ao ano, o poder de compra cai pela metade em cerca de 16 anos (72 ÷ 4,5). Para o ganho real, desconte a inflação da taxa: 8% ao ano com inflação de 4,5% dá cerca de 3,35% ao ano de ganho real, que dobra em cerca de 21 anos.' },
      { q: 'Existe regra para triplicar o dinheiro?', a: 'Sim, a regra de cerca de 115: divida 115 pela taxa anual. A 10% ao ano, 11,5 anos (11,53 na conta exata). Para quadruplicar, a regra de 144, que é dobrar duas vezes.' },
    ],
    related: ['500-reais-por-mes', '1000-reais-por-mes', 'aposentar-com-1-milhao'],
  },
}

// remount por cenário (key = fullPath): SEO, FAQPage e seed sempre frescos
// mesmo em navegação client-side entre cenários irmãos.
definePageMeta({ key: (route) => route.fullPath })

const route = useRoute()
const slug = String(route.params.scenario || '')
const scenario = scenarios[slug]
if (!scenario) {
  throw createError({ statusCode: 404, statusMessage: 'Cenário não encontrado' })
}

const relatedScenarios = scenario.related
  .map((rel) => {
    const item = scenarios[rel]
    return item ? { slug: rel, h1: item.h1, preview: item.preview } : null
  })
  .filter((x): x is { slug: string; h1: string; preview: string } => !!x)

const seed = {
  initial: scenario.inputs.initial,
  monthly: scenario.inputs.monthly,
  rate: scenario.inputs.rate,
  years: scenario.inputs.years,
}
// o estado da conta na página: a tabela ano a ano sai no HTML com o cenário
const conta = useJurosCompostos(seed)

// Data de atualização dinâmica (sinal de frescor pro Google — portado).
const CONTENT_VERSION = '2026-12-10'
const lastUpdated = new Date(CONTENT_VERSION)
const lastUpdatedText = lastUpdated.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const lastUpdatedISO = lastUpdated.toISOString()

const trilha = [
  { name: 'Home', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Juros Compostos', path: '/calculadora/juros-compostos' },
  { name: scenario.h1, path: route.path },
]
const veja = linksVejaTambem({ pagina: 'juros' })

usePageSeo({
  title: scenario.title,
  description: scenario.metaDescription,
  path: route.path,
  breadcrumbs: trilha,
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `${scenario.title} - ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Calculadora financeira',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description: scenario.metaDescription,
    },
    // FAQPage é emitido pelo NuFaqAccordion — fonte única.
  ],
})

// hierarquia da coleção pros crawlers (portado da página antiga)
useHead({ link: [{ rel: 'prev', href: '/calculadora/juros-compostos' }] })
</script>

<template>
  <div>
    <!-- ============ Hero do cenário (texto verbatim, visual Nu) ============ -->
    <section class="jcs__hero">
      <NuTrilha :crumbs="trilha" class="jcs__trilha" />
      <div class="jcs__status">
        <span class="jcs__live"><span class="jcs__live-dot" /> Simulador ao vivo</span>
        <span aria-hidden>·</span>
        <span>Atualizado {{ lastUpdatedText }}</span>
        <span aria-hidden>·</span>
        <NuxtLink to="/calculadora/juros-compostos" class="jcs__back">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          Calculadora de Juros Compostos
        </NuxtLink>
      </div>
      <p class="jcs__eyebrow nu-eyebrow"><MarcaCorte /><span>Cenário · Juros Compostos</span></p>
      <h1 class="jcs__h1">{{ scenario.h1 }}</h1>
      <p class="jcs__lead">{{ scenario.answerFirst }}</p>
      <ul class="jcs__chips">
        <li v-for="badge in scenario.badges" :key="badge.label">
          <span class="jcs__chip-dot" :style="badge.color ? { background: badge.color } : undefined" />
          {{ badge.label }}
        </li>
      </ul>
    </section>

    <!-- ============ Calculadora pré-preenchida (design) ============ -->
    <CalcCompoundSection :conta="conta" section-id="juros">
      <template #title>Juros compostos.</template>
    </CalcCompoundSection>

    <!-- ============ A tabela do cenário, ano a ano (10/12/2026, #246: no HTML do servidor) ============ -->
    <CalcJurosTabela :conta="conta" tone="white" />

    <!-- ============ Outros cenários populares (banda centrada do design) ============ -->
    <CalcBand v-revelar tone="cream" title="Outros cenários populares">
      <template #dek>
        <p>Compare diferentes simulações lado a lado, basta clicar e a calculadora carrega já preenchida com os valores do cenário.</p>
      </template>
      <div class="jcs__scenarios">
        <NuxtLink
          v-for="rel in relatedScenarios"
          :key="rel.slug"
          :to="`/calculadora/juros-compostos/${rel.slug}`"
          class="jcs__scenario"
        >
          <span class="jcs__scenario-label">{{ rel.h1 }}</span>
          <span class="jcs__scenario-sub">{{ rel.preview }}</span>
        </NuxtLink>
      </div>
    </CalcBand>

    <!-- ============ Conteúdo educacional (split: título gigante + prosa, texto verbatim) ============ -->
    <CalcSplit v-revelar tone="white">
      <template #title>{{ scenario.eduH2 }}</template>
      <div class="jcs__prose">
        <div v-for="block in scenario.eduBlocks" :key="block.h3">
          <h3 class="jcs__sub">{{ block.h3 }}</h3>
          <p v-for="(p, i) in block.paragraphs" :key="i">{{ p }}</p>
        </div>
      </div>
    </CalcSplit>

    <!-- ============ FAQ (anatomia EXATA do design: banda creme, cards brancos, pill IA) ============ -->
    <CalcSplit v-revelar tone="cream" wide>
      <template #title>Perguntas frequentes sobre este cenário</template>
      <template #left>
        <CalcPerguntarIa />
      </template>
      <NuFaqAccordion :key="slug" :items="scenario.faq" surface="white" />
    </CalcSplit>

    <NuVejaTambem :links="veja" />

    <!-- a faixa azul de ponta a ponta, fora da última faixa de texto (dono, 21/10/2026) -->
    <CalcFaixaCta
      titulo="Quer mais controle sobre seus investimentos?"
      texto="Cadastre-se na Aportou e acompanhe sua carteira com análises em tempo real e IA."
      :primario="{ label: 'Criar conta grátis', gesto: 'guardar', comConta: '/assinar?quiz=1&de=juros-cenario' }"
      :secundario="{ label: 'Voltar para a calculadora', to: '/calculadora/juros-compostos' }"
    />
  </div>
</template>

<style scoped>
/* ——— hero ——— */
/* Aportou (11/11/2026): creme da página, eyebrow com o corte, selos de raio 8 */
.jcs__trilha { margin: 0 0 8px; }
.jcs__hero {
  background: var(--nu-page);
  padding: clamp(48px, 6.5vw, 88px) max(clamp(22px, 5.5vw, 80px), calc((100% - 1240px) / 2)) clamp(40px, 5vw, 64px);
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) both;
}
.jcs__status {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); margin-bottom: 22px;
}
.jcs__live { display: inline-flex; align-items: center; gap: 8px; color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.jcs__live-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--nu-green); flex-shrink: 0; }
.jcs__back {
  display: inline-flex; align-items: center; gap: 9px;
  background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-line);
  border-radius: var(--nu-r-pill); min-height: 44px; padding: 0 20px;
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.jcs__back:hover { box-shadow: inset 0 0 0 1.5px var(--nu-ink); color: var(--nu-ink); }
.jcs__back:active { transform: scale(.98); }
.jcs__eyebrow { margin: 0; }
.jcs__h1 {
  margin: 18px 0 0; color: var(--nu-ink);
  font-size: clamp(34px, 4.6vw, 64px); font-weight: var(--nu-w-display);
  letter-spacing: -0.035em; line-height: 1.02; max-width: 1080px;
}
.jcs__lead {
  color: var(--nu-gray-3); font-size: clamp(18px, 1.5vw, 21px); font-weight: var(--nu-w-texto);
  line-height: 1.45; margin: 20px 0 0; max-width: 840px;
}
.jcs__chips { list-style: none; display: flex; gap: 10px; flex-wrap: wrap; margin: 26px 0 0; padding: 0; }
.jcs__chips li {
  display: inline-flex; align-items: center; gap: 8px;
  background: var(--nu-cream-2); border-radius: var(--nu-r-tag);
  padding: 6px 11px; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio);
}
.jcs__chip-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--nu-blue); flex-shrink: 0; }

/* ——— cenários relacionados (grid de tiles do exemplar: jc__scenarios) ——— */
.jcs__scenarios {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px; margin-top: clamp(24px, 3.5vw, 36px);
}
.jcs__scenario {
  background: var(--nu-white); box-shadow: var(--nu-shadow-branco); border-radius: var(--nu-r-tile); padding: 16px 18px;
  display: flex; flex-direction: column; gap: 3px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.jcs__scenario:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.jcs__scenario:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.jcs__scenario:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.jcs__scenario-label { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); letter-spacing: -.1px; }
.jcs__scenario-sub { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); }

/* ——— prosa da coluna direita (bandas split do design: jc__prose) ——— */
.jcs__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  line-height: 1.7;
}
.jcs__prose p:last-child { margin-bottom: 0; }

/* ——— sub-heading dentro da prosa (exemplar: jc__sub) ——— */
.jcs__sub { margin: clamp(24px, 3vw, 34px) 0 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: -.3px; }
.jcs__sub + p { margin-top: 10px; }
.jcs__prose > div:first-child .jcs__sub { margin-top: 0; }

</style>
