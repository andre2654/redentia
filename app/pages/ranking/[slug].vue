<script setup lang="ts">
// /ranking/[slug] — detalhe dos 22 rankings (PLANO-RANKINGS.md). Slugs
// ANTIGOS preservados verbatim (equity de SEO + conserta os 20 links das
// calculadoras) + tesouro-direto novo.
//
// O pódio e a tabela usam a mesma lista. Texto e perguntas seguem no HTML inicial.
// ?type= deep-linkável ("já vir buscado"); backend fora → estado honesto.
import type { RankingCopy, RankingParagraph } from '~/types/rankings'
import { criteriosRanking } from '~/content/rankings/criterios'
import { RANKINGS } from '~/content/rankings/registry'

// type guards da união RankingParagraph (string | h3 | ul | link-prefixado)
const isH3 = (p: RankingParagraph): p is { h3: string } => typeof p === 'object' && 'h3' in p
const isUl = (p: RankingParagraph): p is { ul: string[] } => typeof p === 'object' && 'ul' in p
const isLinked = (p: RankingParagraph): p is { linkText: string; href: string; text: string } =>
  typeof p === 'object' && 'href' in p

const route = useRoute()
const slug = String(route.params.slug ?? '')
const meta = RANKINGS[slug]

// o sujeito das linhas que vão ao chat ("3º PETR4 · Maiores DY")
proverSobreDoContexto(() => meta?.title)
if (!meta) {
  throw createError({ statusCode: 404, statusMessage: 'Ranking não encontrado', fatal: true })
}
const ano = useAnoDaEdicao()

// ————— copy (lazy-import por slug: 1 chunk por ranking, SSR-safe) —————
const EMPTY_COPY: RankingCopy = { answerFirst: '', educationalSections: [], crossLinks: [], faqItems: [] }
const copyLoaders = import.meta.glob<{ default: RankingCopy }>('../../content/rankings/copy/*.ts')
const loader = copyLoaders[`../../content/rankings/copy/${slug}.ts`]
const copy: RankingCopy = loader ? (await loader()).default : EMPTY_COPY

// ————— dados (SSR, reativo a ?type=) —————
const {
  rows, tesouroRows, indice, count, pending, unavailable,
  activeType, setType, isTesouro, columns,
} = useRanking(meta)

const isScore = slug === 'redentia-score'
// Graham e Bazin: a conta é educacional. Não há componente compartilhado de aviso;
// o parágrafo segue o mesmo papel do aviso da calculadora de preço teto.
const notaDaFormula = meta.primaryMetric === 'upsidePct'
  ? 'Estimativa educacional pela fórmula, não é recomendação de investimento.'
  : ''


const primaryLabel = computed(() => {
  if (meta.primaryMetric === 'upsidePct') return 'Diferença sobre a cotação'
  if (meta.primaryMetric === 'revenueGrowth5y' || meta.primaryMetric === 'netIncomeGrowth5y') return 'Crescimento médio anual'
  if (meta.primaryMetric === 'roe') return 'ROE'
  if (meta.primaryMetric === 'netMargin') return 'Margem líquida'
  if (meta.primaryMetric === 'change' && meta.changeLabel) return meta.changeLabel === '30d' ? 'Variação em 30 dias' : 'Variação em 12 meses'
  return RANKING_COLUMNS[meta.primaryMetric].label
})

// ————— SEO —————
// FAQPage JSON-LD é emitido pelo NuFaqAccordion (fonte única — não duplicar).
// ItemList: top 10 → /asset/<t> (só equity; tesouro não tem página de ativo).
// Vive num useHead REATIVO próprio: o usePageSeo serializa structuredData no
// setup, ANTES das rows resolverem — o computed garante o ItemList no SSR.
const rankingOrigin = useSiteOrigin()
const dataDate = computed(() => rankingDataDate(rows.value))
const itemListScript = computed(() => {
  const top = rows.value.slice(0, 10)
  if (!top.length) return []
  return [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${meta.title} - Top 10`,
      // baixas (side=bottom) emitiam Ascending na antiga — paridade JSON-LD.
      itemListOrder: meta.extraParams?.side === 'bottom'
        ? 'https://schema.org/ItemListOrderAscending'
        : 'https://schema.org/ItemListOrderDescending',
      numberOfItems: top.length,
      // Sinal de frescor: o pregão do preço mais recente ENTRE AS LINHAS
      // exibidas (price_date da API). Era `new Date()`, que dizia "hoje" até
      // com o preço parado (congelamento de 28/08 a 17/09/2026). Sem data, a
      // propriedade não sai.
      ...(dataDate.value ? { dateModified: dataDate.value } : {}),
      itemListElement: top.map((row, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: `${rankingTicker(row)}${rankingName(row) ? ` - ${rankingName(row)}` : ''}`,
        // URL ABSOLUTA: era relativa ("/asset/PETR4"). schema.org espera URL
        // resolvível, e o Google não garante resolução de caminho relativo em
        // JSON-LD — na prática os 10 itens de cada um dos 22 rankings viravam
        // referência morta. Maiúscula porque o canônico do ativo é maiúsculo
        // (asset/[ticker].vue:42 faz 301 de caixa).
        url: `${rankingOrigin}/asset/${rankingTicker(row).toUpperCase()}`,
      })),
    }),
  }]
})
useHead({ script: itemListScript })

usePageSeo({
  title: textoDaEdicao(meta.metaTitle, ano),
  description: meta.metaDescription,
  path: `/ranking/${slug}`,
  dateModified: dataDate,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
    { name: meta.title, path: `/ranking/${slug}` },
  ],
  structuredData: [
    {
      '@type': 'WebApplication',
      name: `${meta.title} - ${MARCA.nome}`,
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Ranking de ativos',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      description: meta.metaDescription,
    },
  ],
})

const podio = computed(() => isTesouro ? podioTesouro(tesouroRows.value) : podioRanking(rows.value, meta.primaryMetric))
const filtro = computed(() => isTesouro ? indice.value : activeType.value)
const link = computed(() => {
  const base = '/ranking/' + slug
  if (isTesouro) return indice.value === 'prefixado' ? base : base + '?indice=' + indice.value
  return activeType.value === 'todos' ? base : base + '?type=' + activeType.value
})
const retorno = computed(() => {
  if (isTesouro) return '/rankings?classe=renda-fixa'
  return activeType.value === 'todos' ? '/rankings' : '/rankings?classe=' + activeType.value
})
const temas = [
  ...(copy.methodologySteps?.length ? ['Como a nota é calculada'] : []),
  ...copy.educationalSections.map(s => s.h2),
]
const painel = (i: number) => 'tema' + (i + (copy.methodologySteps?.length ? 1 : 0))
const chegando = computed(() => pending.value && !count.value)
// as colunas de número do esqueleto: a métrica, a cotação, as demais e o detalhe do score
const colunasDoEsqueleto = computed(() => (isTesouro ? 4 : columns.value.length + 1 + (isScore ? 1 : 0)))
/** erro: pede a lista de novo (o mesmo pedido do useRanking, pela chave dele) */
function tentarDeNovo() { void refreshNuxtData(`ranking-${slug}`) }
</script>

<template>
  <div>
    <CalcTopo rankings :retorno="retorno">{{ meta.title }}</CalcTopo>
    <RankPainel
      :titulo="meta.title" :itens="podio" :assunto="slug" :filtro="filtro" :link="link"
      :rotulo="isTesouro ? 'Taxa anual de compra' : primaryLabel" :data="rows[0]?.price_date"
      :metrica="isTesouro ? undefined : meta.primaryMetric" :carregando="pending"
      :destino="count ? link + '#lista' : undefined" :acao="isTesouro ? 'Ver títulos' : 'Ver lista'"
      :nota="notaDaFormula || (isTesouro ? 'Compare taxas do mesmo indexador e prazo.' : '')"
    >
      <template v-if="isTesouro" #filtro>
        <RankFiltro rotulo="Indexador do Tesouro" :opcoes="indicesTesouro" :model-value="indice"
          @update:model-value="$router.replace({ query: { ...route.query, indice: $event === 'prefixado' ? undefined : $event } })" />
      </template>
      <template v-else-if="meta.types.length > 1" #filtro>
        <RankTypeTabs :types="meta.types" :model-value="activeType" :ocupado="pending" @update:model-value="setType" />
      </template>
      <template #criterios>
        <p>{{ criteriosRanking[slug] || meta.lead }}</p>
        <p v-if="rows.some(r => r.price_date && r.price_date !== rows[0]?.price_date)">A data no cartão é a da primeira cotação. Outros ativos podem ter pregões diferentes.</p>
      </template>
      <template #vazio>
        <MercadoEstado v-if="unavailable || isTesouro" tipo="erro" titulo="Dados indisponíveis agora.">
          <template #acao><NuLinkSeta @click="tentarDeNovo">Tentar de novo</NuLinkSeta></template>
        </MercadoEstado>
        <MercadoEstado v-else titulo="Nenhum ativo com dados para este filtro.">
          <template #acao>
            <NuLinkSeta v-if="activeType !== 'todos'" @click="setType('todos')">Ver todos os ativos</NuLinkSeta>
            <NuLinkSeta v-else to="/rankings">Ver outros rankings</NuLinkSeta>
          </template>
        </MercadoEstado>
      </template>
    </RankPainel>

    <RankLista v-if="count || chegando" :key="filtro" v-slot="{ posicoes }" :itens="isTesouro ? tesouroRows : rows" :tesouro="isTesouro">
      <MercadoEsqueleto v-if="pending" :colunas="colunasDoEsqueleto" :logo="!isTesouro" rotulo="Carregando o ranking" />
      <RankTesouroTable v-else-if="isTesouro" :rows="tesouroRows" :posicoes="posicoes" />
      <RankTable compacta v-else :key="activeType" :rows="rows" :columns="columns" :change-label="meta.changeLabel"
        :breakdown="isScore" :primary="meta.primaryMetric" :posicoes="posicoes" />
      <p v-if="meta.linkDaLista" class="rks__seguir">
        <NuLinkSeta :to="meta.linkDaLista.to">{{ meta.linkDaLista.texto }}</NuLinkSeta>
      </p>
    </RankLista>

    <CalcGuia v-if="temas.length" :temas="temas" titulo="Guia do ranking">
      <template v-if="copy.methodologySteps?.length" #tema0>
        <div class="rks__prose">
          <h2 class="cgu__titulo">Como a nota é calculada</h2>
          <p v-for="p in copy.methodologyIntro" :key="p">{{ p }}</p>
          <div v-for="s in copy.methodologySteps" :key="s.title">
            <h3>{{ s.title }}</h3>
            <p>{{ s.body }}</p>
          </div>
          <code v-if="copy.methodologyFormula">{{ copy.methodologyFormula }}</code>
        </div>
      </template>
      <template v-for="(section, idx) in copy.educationalSections" :key="section.h2" #[painel(idx)]>
        <div class="rks__prose">
          <h2 class="cgu__titulo">{{ section.h2 }}</h2>
          <template v-for="(para, pIdx) in section.paragraphs" :key="pIdx">
            <h3 v-if="isH3(para)">{{ para.h3 }}</h3>
            <ul v-else-if="isUl(para)">
              <li v-for="item in para.ul" :key="item">{{ item }}</li>
            </ul>
            <p v-else-if="isLinked(para)"><NuxtLink :to="para.href">{{ para.linkText }}</NuxtLink>{{ para.text }}</p>
            <p v-else>{{ para }}</p>
          </template>
        </div>
      </template>
    </CalcGuia>
    <CalcDuvidas v-if="copy.faqItems.length" :total="copy.faqItems.length">
      <NuFaqAccordion :items="copy.faqItems" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="copy.crossLinks.map(l => ({ href: l.href, label: l.title }))" />
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=ranking' }" />
  </div>
</template>

<style scoped>
.rks__prose :is(p,ul) { margin:0 0 14px; }
.rks__prose h3 { margin:20px 0 6px; font-size:19px; font-weight:600; }
.rks__prose a { text-decoration:underline; color:var(--nu-blue-text); }
/* No celular o assunto já está escrito no seletor do guia. */
@media(max-width:800px) {
  .rks__prose .cgu__titulo { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
}
</style>
