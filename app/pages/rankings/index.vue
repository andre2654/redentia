<script setup lang="ts">
import type { RankingClasse, RankingMeta } from '~/types/rankings'
import { RANKINGS, RANKING_TEMAS } from '~/content/rankings/registry'

const route = useRoute()
const router = useRouter()

const ALL = Object.values(RANKINGS)

// ————— filtro por classe (?classe=) —————
const CLASSE_LABELS: Record<string, RankingClasse | null> = {
  'Todos': null,
  'Ações': 'acoes',
  'FIIs': 'fiis',
  'BDRs': 'bdrs',
  'Renda fixa': 'renda-fixa',
}
const pillItems = Object.keys(CLASSE_LABELS)
const opcoesDoTrilho = pillItems.map((l) => ({ valor: l, rotulo: l }))

const activeClasse = computed<RankingClasse | null>(() => {
  const q = String(route.query.classe ?? '')
  return (['acoes', 'fiis', 'bdrs', 'renda-fixa'] as const).includes(q as RankingClasse)
    ? (q as RankingClasse)
    : null
})
const activePill = computed(
  () => pillItems.find((l) => CLASSE_LABELS[l] === activeClasse.value) ?? 'Todos',
)
function setPill(label: string) {
  const classe = CLASSE_LABELS[label]
  const query = { ...route.query }
  if (classe) query.classe = classe
  else delete query.classe
  router.replace({ query })
}

const campo = ref<{ limpar: () => void }>()
const busca = ref('')
const termo = computed(() => termoRanking(busca.value))
watch(activeClasse, () => { busca.value = '' })
const sinonimos: Record<string, string> = {
  'maiores-dividend-yield': 'dy dividendos proventos',
  'maiores-roe': 'roe rentabilidade',
  'mais-baratas-graham': 'preço teto valuation',
  'mais-baratas-bazin': 'preço teto dividendos',
  'menores-pl': 'pl p/l',
  'tesouro-direto': 'selic ipca prefixado renda fixa',
  'redentia-score': 'nota',
}
const especiais = computed(() => {
  const acoes = !activeClasse.value || activeClasse.value === 'acoes'
  const fundos = !activeClasse.value || activeClasse.value === 'fiis'
  const inclui = (texto: string) => correspondeRanking(texto, termo.value)
  return {
    dividendos: acoes && inclui('Ações que pagam dividendos proventos'),
    frequencia: acoes && inclui('Frequência de dividendos mensais calendário proventos'),
    baratas: acoes && inclui('Ações baratas valuation preço justo Graham Bazin'),
    fiis: fundos && inclui('FIIs por renda e volume fundos imobiliários dy dividendos'),
    small: acoes && inclui('Small caps pequenas empresas'),
    bolsa: acoes && inclui('A bolsa em 2026, ação por ação estudo Ibovespa CDI'),
    guia: fundos && inclui('Guia de FIIs fundos imobiliários'),
  }
})
const grupos = computed(() => RANKING_TEMAS.map(tema => ({
  tema,
  items: ALL.filter(m => m.tema === tema && (!activeClasse.value || m.classe.includes(activeClasse.value))
    && correspondeRanking([m.title, tema, m.slug, sinonimos[m.slug], ...m.classe].join(' '), termo.value)),
})).filter(g => g.items.length
  || (g.tema === 'Renda e dividendos' && (especiais.value.dividendos || especiais.value.frequencia))
  || (g.tema === 'Valuation e preço justo' && especiais.value.baratas)))
const quantidade = computed(() => grupos.value.reduce((n, g) => n + g.items.length, 0)
  + Object.values(especiais.value).filter(Boolean).length)

usePageSeo({
  title: `Rankings da B3 ${useAnoDaEdicao()}: Top Ações, FIIs, BDRs e Tesouro`,
  description: 'Todos os rankings da bolsa brasileira em um lugar: dividend yield, valor de mercado, Graham, Bazin, ROE, crescimento, Aportou Score e Tesouro Direto. Atualizados diariamente.',
  path: '/rankings',
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
  ],
  structuredData: [{
    '@type': 'ItemList',
    name: `Rankings da B3 - ${MARCA.nome}`,
    numberOfItems: ALL.length,
    itemListElement: ALL.map((m, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: m.title,
      url: `/ranking/${m.slug}`,
    })),
  }],
})

const destaque = computed(() => {
  const classe = activeClasse.value
  const slug = classe === 'renda-fixa' ? 'tesouro-direto' : classe === 'fiis' ? 'maiores-dividend-yield'
    : classe === 'bdrs' ? 'maiores-valor-mercado' : 'redentia-score'
  return RANKINGS[slug]!
})
function tipo(meta: RankingMeta) {
  const classe = activeClasse.value
  return classe && classe !== 'renda-fixa' && meta.types.includes(classe) ? classe : 'todos'
}
function caminho(meta: RankingMeta) {
  const filtro = tipo(meta)
  return '/ranking/' + meta.slug + (filtro === 'todos' ? '' : '?type=' + filtro)
}
const link = computed(() => '/rankings' + (activeClasse.value ? '?classe=' + activeClasse.value : ''))
const { data: itens, pending } = await useAsyncData(
  () => 'rankings-destaque-' + caminho(destaque.value),
  async () => {
    const meta = destaque.value
    const filtro = tipo(meta)
    try {
      if (meta.endpoint === 'tesouro') return podioTesouro(porIndexador(await fetchTesouroRanking(), 'prefixado'))
      const resp = await fetchRanking(meta.endpoint, rankingFetchParams(meta, filtro))
      const tabela = rankingTable(resp.data ?? [], rankingColumnsFor(meta, filtro), meta.primaryMetric, 50)
      return podioRanking(tabela.rows, meta.primaryMetric)
    } catch {
      return []
    }
  },
)
</script>

<template>
  <div>
    <CalcTopo inicio>Rankings da B3</CalcTopo>
    <RankPainel titulo="Rankings da B3" :itens="itens ?? []" assunto="rankings" :filtro="activeClasse ?? ''" :link="link"
      :rotulo="destaque.endpoint === 'tesouro' ? 'Tesouro Prefixado' : destaque.title" :indice="link + '#temas'" :destino="caminho(destaque)" acao="Ver ranking" :carregando="pending">
      <template #filtro>
        <div class="rkh__filtro">
          <NuTrilho :opcoes="opcoesDoTrilho" :model-value="activePill" rotulo="Filtrar rankings por classe" @update:model-value="setPill" />
          <RankFiltro :opcoes="opcoesDoTrilho" :model-value="activePill" rotulo="Filtrar rankings por classe" @update:model-value="setPill" />
        </div>
      </template>
      <template #vazio><p>Prévia indisponível. Escolha um ranking abaixo.</p></template>
    </RankPainel>
    <header id="temas" class="rkh__topo">
      <h2>Por tema <small role="status">{{ quantidade }} {{ quantidade === 1 ? 'resultado' : 'resultados' }}</small></h2>
      <RankBusca ref="campo" v-model="busca" rotulo="Buscar ranking ou indicador" />
    </header>
    <nav class="rkh" aria-label="Rankings por tema">
      <section v-if="!quantidade" class="rkh__vazio">
        <p>Nenhum resultado{{ activeClasse ? ' em ' + activePill : '' }}.</p>
        <button type="button" @click="campo?.limpar()">Limpar busca</button>
      </section>
      <section v-for="g in grupos" :key="g.tema">
        <h2>{{ g.tema }}</h2>
        <NuxtLink v-for="m in g.items" :key="m.slug" :data-slug="m.slug" :to="caminho(m)"
          v-contexto-chat="{ id: 'ranking:' + m.slug, tipo: 'ranking', rotulo: rotuloCurto('Ranking · ' + m.title) }">
          {{ m.title }} <HomeNovaSeta />
        </NuxtLink>
        <NuxtLink v-if="especiais.dividendos && g.tema === 'Renda e dividendos'" to="/acoes-que-pagam-dividendos">Ações que pagam dividendos <HomeNovaSeta /></NuxtLink>
        <NuxtLink v-if="especiais.frequencia && g.tema === 'Renda e dividendos'" to="/acoes-que-pagam-dividendos-mensais">Frequência de dividendos <HomeNovaSeta /></NuxtLink>
        <NuxtLink v-if="especiais.baratas && g.tema === 'Valuation e preço justo'" to="/ranking/acoes-baratas">Ações baratas <HomeNovaSeta /></NuxtLink>
      </section>
      <section v-if="especiais.fiis || especiais.small || especiais.guia || especiais.bolsa">
        <h2>Listas especiais</h2>
        <NuxtLink v-if="especiais.fiis" to="/rankings/fiis">FIIs por renda e volume <HomeNovaSeta /></NuxtLink>
        <NuxtLink v-if="especiais.small" to="/rankings/small-caps">Small caps <HomeNovaSeta /></NuxtLink>
        <NuxtLink v-if="especiais.guia" to="/fiis">Guia de FIIs <HomeNovaSeta /></NuxtLink>
        <NuxtLink v-if="especiais.bolsa" to="/estudos/bolsa-2026">A bolsa em 2026, ação por ação <HomeNovaSeta /></NuxtLink>
      </section>
    </nav>
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=rankings' }" />
  </div>
</template>

<style scoped>
.rkh__topo { margin:0 var(--nu-coluna) 18px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px; scroll-margin-top:90px; }
.rkh__topo h2 { margin:0; font:300 clamp(29px,3vw,42px)/1.1 var(--nu-hn-serifa); letter-spacing:-.03em; }
.rkh__topo small { font:500 15px var(--nu-font); color:var(--nu-hn-cinza-2); letter-spacing:0; white-space:nowrap; }
.rkh__vazio { text-align:center; }
.rkh__vazio button { min-height:44px; padding:0 14px; font:550 15px var(--nu-font); background:var(--nu-blue-bg); color:var(--nu-blue-text); border:0; border-radius:10px; cursor:pointer; }
.rkh section:only-child { grid-column:1/-1; }
.rkh { margin:0 var(--nu-coluna) clamp(48px,6vw,90px); display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; scroll-margin-top:90px; }
.rkh section { padding:24px 28px 14px; background:var(--nu-white); border-radius:var(--nu-r-card-lg); box-shadow:var(--nu-shadow-branco); }
.rkh h2 { margin:0 0 12px; font:300 clamp(28px,2.5vw,36px)/1.12 var(--nu-hn-serifa); letter-spacing:-.035em; }
.rkh a { display:flex; align-items:center; gap:10px; justify-content:space-between; min-height:52px; padding:10px 0; font-weight:500; text-decoration:none; color:var(--nu-ink); }
.rkh a + a { border-top:1px solid var(--nu-hn-fio); }
.rkh a:hover,.rkh svg { color:var(--nu-blue-text); }
.rkh a:focus-visible { outline:3px solid var(--nu-blue); outline-offset:2px; }
.rkh__filtro { width:100%; }
.rkh__filtro select { display:none; }
@media(max-width:760px) {
  .rkh__topo { margin-inline:12px; }
  .rkh { grid-template-columns:1fr; margin-inline:12px; gap:14px; }
  .rkh section { padding:20px 18px 8px; }
  .rkh__filtro { width:auto; }
  .rkh__filtro > :first-child { display:none; }
  .rkh__filtro select { display:block; }
}
</style>
