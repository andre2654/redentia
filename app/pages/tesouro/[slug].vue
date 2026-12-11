<script setup lang="ts">
// /tesouro/[slug] — detalhe do título público. Referência FUNCIONAL (não
// visual): Frontend/app/pages/tesouro/[slug].vue (taxa como "preço", cards
// compra/venda, gráfico com toggle cotação↔taxa, interpretações por regra).
// O layout default já renderiza NuHeader + NuMarketTicker + NuFooter; aqui
// vive o miolo na linguagem Nu: topo em duas colunas (creme: taxa-herói |
// Compra/Venda no cartão carvão) → gráfico (navy, toggle preço↔taxa + ranges) → leituras por regra →
// ferramentas relacionadas → FAQ → CTA.
//
// SEO: SSR-first (detalhe buscado no servidor via useAsyncData — taxa real no
// HTML da 1ª resposta), canonical minúsculo com 301 do uppercase, JSON-LD
// FinancialProduct + BreadcrumbList + FAQPage (via NuFaqAccordion, fonte
// única). Slug inexistente → 404 real; backend fora → 503 (não envenena o
// índice). routeRules '/tesouro/**' já cacheia 600s+swr no nuxt.config.

// Slugs reais são kebab-case minúsculo (tesouro-ipca-2029…). Fora do formato
// → 404 antes de qualquer fetch; uppercase → 301 pro canonical.
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,80}$/

definePageMeta({
  azul: true,
  middleware: [
    (to) => {
      const raw = String(to.params.slug ?? '')
      const lower = raw.toLowerCase()
      if (!SLUG_RE.test(lower)) {
        return abortNavigation(createError({ statusCode: 404, statusMessage: 'Título não encontrado' }))
      }
      if (raw !== lower) {
        return navigateTo(`/tesouro/${lower}`, { redirectCode: 301, replace: true })
      }
    },
  ],
})

const slug = String(useRoute().params.slug ?? '').toLowerCase()
// o sujeito dos cartões que vão ao chat ("P/L PETR4"): useSobreDoContexto
proverSobreDoContexto(() => data.value?.hero.name)

const {
  data, error,
  activeRange, activeMode, setRange, setMode, rangeLoading,
  chartPoints, chartCurrentLabel, chartUnavailable, latestRates,
} = await useTesouroTitle(slug)

const { isAuthenticated } = useAuthState() // CTA final só pra visitante deslogado

if (error.value || !data.value) {
  const status = (error.value as { statusCode?: number } | null)?.statusCode
  throw createError({
    statusCode: status === 404 ? 404 : 503,
    statusMessage: status === 404 ? 'Título não encontrado' : 'Dados temporariamente indisponíveis',
    fatal: true,
  })
}

const titulo = computed(() => data.value!)
/** 'Tesouro IPCA+ 2029' → 'IPCA+ 2029' (H2 do gráfico, sem repetir a marca) */
const shortName = computed(() => titulo.value.hero.name.replace(/^Tesouro\s+/i, ''))
const quantoRendeHref = computed(() => {
  const t = titulo.value.raw
  const maturity = t.maturity_date ? t.maturity_date.slice(0, 10) : null
  const ok = paginaTesouroValida({
    slug,
    name: t.name,
    indexer: t.indexer,
    rateNumeric: t.rate_numeric,
    referenceRate: t.reference_rate,
    maturity,
    hoje: spISODate(),
  })
  return ok ? `/quanto-rende/tesouro/${slug}` : null
})

const nfBrl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const sideCards = computed(() => {
  const t = titulo.value.raw
  return [
    {
      label: 'Compra',
      priceFmt: t.price_buy != null ? nfBrl.format(t.price_buy) : '—',
      rateFmt: latestRates.value.buy,
      note: 'Quanto custa investir neste título hoje, pelo preço unitário do Tesouro Nacional.',
    },
    {
      label: 'Venda',
      priceFmt: t.price_sell != null ? nfBrl.format(t.price_sell) : '—',
      rateFmt: latestRates.value.sell,
      note: 'Quanto o Tesouro paga se você vender o título hoje, antes do vencimento.',
    },
  ]
})

/* ————— SEO ————— */
const origin = useSiteOrigin()
const structuredData: Record<string, unknown>[] = [
  {
    '@type': 'FinancialProduct',
    name: titulo.value.hero.name,
    description: titulo.value.seo.description,
    category: 'Government Bond',
    identifier: slug,
    url: `${origin}/tesouro/${slug}`,
    // O emissor é o Tesouro Nacional. A Redentia informa sobre o título, não o
    // distribui: declarar `provider: Redentia` era afirmação falsa em dado
    // estruturado, do mesmo tipo que a trava de copy de compliance evita.
    provider: { '@type': 'GovernmentOrganization', name: 'Tesouro Nacional', url: 'https://www.tesourodireto.com.br' },
    // `offers` REMOVIDO (2026-08-03). Declarava availability InStock e um preço
    // de compra num produto que este site não vende. Além de falso, era o que
    // fazia o Google renderizar a página como snippet de produto: o relatório de
    // Aspecto da pesquisa do trimestre tem UMA linha, "Snippets do produto",
    // com 1.858 impressões e 5 cliques (CTR 0,27%, posição 14,93). Os outros 14
    // blocos de Offer do site declaravam price '0' e saíram no mesmo commit.
  },
]

usePageSeo({
  title: titulo.value.seo.title,
  description: titulo.value.seo.description,
  path: `/tesouro/${slug}`,
  structuredData,
  // último preço publicado na série do título (não o refreshed_at, que é a
  // hora em que o scraper regravou a linha)
  dateModified: titulo.value.raw.price_date,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Tesouro Direto', path: '/tesouro' },
    { name: titulo.value.hero.name, path: `/tesouro/${slug}` },
  ],
})

// Segunda passada (08/12/2026): o "Perguntar à IA" saiu (a conversa mora no
// lançador do canto, identidade-nova §7c); as perguntas prontas vão para o painel.
useChatDaPagina(() => ({ sugestoes: titulo.value.faq.slice(0, 3).map((f) => f.q) }))

// Títulos atrelados à Selic (Tesouro Selic e Reserva) levam à conta com aporte
// mensal de /calculadora/selic: "calculadora selic" tem índice 26 no Trends
// (Brasil, 12 meses, lido em 10/12/2026) e a página nasceu sem link de entrada
// além de /calculadoras e /calculadora/cdi.
const ehSelic = computed(() => classeDeTesouro({
  slug,
  name: titulo.value.raw.name,
  indexer: titulo.value.raw.indexer,
}) === 'selic')

const continuar = computed(() => [
  ...(ehSelic.value ? [{ titulo: 'Calculadora da Selic com aporte mensal', texto: 'Quanto rende o Tesouro Selic com valor inicial, aporte por mês, IR e custódia.', to: '/calculadora/selic' }] : []),
  { titulo: 'Ranking do Tesouro Direto', texto: 'Compare este título com os demais, ordenados pela maior taxa de hoje.', to: '/ranking/tesouro-direto' },
  ...(quantoRendeHref.value ? [{ titulo: 'Quanto rende um valor neste título', texto: 'A taxa de hoje aplicada a um valor, com o bruto e o IR quando a conta fecha.', to: quantoRendeHref.value }] : []),
  { titulo: 'Simular na calculadora de juros compostos', texto: 'Abre a simulação já preenchida com uma taxa nominal estimada pra este título.', to: titulo.value.calcHref },
])
</script>

<template>
  <div class="tsd" :class="{ 'nu-fim-do-corpo': isAuthenticated }">
    <!-- ============ O topo azul: a migalha, o H1 (o nome do título) e a taxa como o número ============ -->
    <TesouroHero :hero="titulo.hero" />

    <!-- ============ Os preços de hoje (compra e venda) ============ -->
    <section class="tsd__bloco nu-secao--primeira tsd__precos">
      <TesouroSideCards :cards="sideCards" />
      <p v-if="slug.startsWith('tesouro-reserva')" class="tsd__guia">
        <NuxtLink to="/tesouro/tesouro-reserva">Como funciona o Tesouro Reserva</NuxtLink>
      </p>
    </section>

    <!-- ============ Histórico (preço↔taxa + períodos) ============ -->
    <TesouroChartSection
      :name="shortName"
      :points="chartPoints"
      :stats="titulo.stats"
      :range="activeRange"
      :mode="activeMode"
      :range-loading="rangeLoading"
      :current-label="chartCurrentLabel"
      :unavailable="chartUnavailable"
      @update:range="setRange"
      @update:mode="setMode"
    />

    <!-- ============ Leituras determinísticas (regras, zero LLM) ============ -->
    <section class="tsd__bloco nu-secao--bloco" aria-labelledby="tsd-leitura">
      <div class="nu-secao__cabeca">
        <div>
          <p class="nu-secao__rotulo">Leitura do título</p>
          <h2 id="tsd-leitura" class="nu-secao__titulo">Como ler este título</h2>
        </div>
      </div>
      <div class="tsd__readings">
        <article v-for="r in titulo.readings" :key="r.title" class="nu-cartao-b tsd__reading">
          <h3 class="tsd__reading-title">{{ r.title }}</h3>
          <p class="tsd__reading-body">{{ r.body }}</p>
        </article>
      </div>
    </section>

    <!-- ============ Ferramentas relacionadas ============ -->
    <NuVejaTambem forma="grade" titulo="Continue a análise" nivel="h2" tag="h3" :itens="continuar" />

    <!-- ============ FAQ (FAQPage JSON-LD via NuSecaoFaq, fonte única) ============ -->
    <NuSecaoFaq :titulo="`Perguntas frequentes sobre o ${shortName}`" :itens="titulo.faq" regua class="nu-secao--bloco" />

    <!-- ============ Fecho (só deslogado): o cartão branco com o botão azul (MercadoFecho) ============ -->
    <MercadoFecho
      v-if="!isAuthenticated" eyebrow="Sua carteira" fundo="pagina"
      :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=tesouro-titulo' }"
      :secondary="{ label: 'Ver todos os títulos', to: '/tesouro' }"
    >
      <template #title>Acompanhe seus títulos na Aportou</template>
      <template #subtitle>Cadastre-se e veja renda fixa, ações e FIIs em uma carteira só, com análises automáticas e dados atualizados diariamente.</template>
    </MercadoFecho>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): o topo é o azul (TesouroHero); depois dele os
   preços de hoje a um respiro de topo, e cada bloco a um respiro de bloco
   (identidade-nova §11.13), todos na régua da coluna. As leituras são o cartão
   branco de 24; "Continue a análise" é o NuVejaTambem em grade; o FAQ é o
   NuSecaoFaq na largura da coluna (o "Perguntar à IA" saiu). */
.tsd__bloco { padding-inline: var(--nu-coluna); }
.tsd__guia { margin: 20px 0 0; font-size: 15px; font-weight: var(--nu-w-medio); }
.tsd__guia a { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: 3px; }
.tsd__readings { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.tsd__reading { padding: 24px; }
.tsd__reading-title { margin: 0 0 8px; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.tsd__reading-body { margin: 0; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; }
@media (max-width: 1023px) { .tsd__readings { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) { .tsd__reading { padding: 20px; } }
</style>
