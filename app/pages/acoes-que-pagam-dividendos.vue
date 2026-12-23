<script setup lang="ts">
// /acoes-que-pagam-dividendos — ações do ranking de DY, com último pagamento
// e meses com provento. Sem a API, a lista não aparece. Não é recomendação.
import {
  ACOES_DIV_CRITERIO,
  ACOES_DIV_DESCRIPTION,
  ACOES_DIV_FAQ,
  ACOES_DIV_H1,
  ACOES_DIV_METODO,
  ACOES_DIV_PATH,
  ACOES_DIV_SUBTITLE,
  ACOES_DIV_TITLE,
} from '~/content/seo/acoes-dividendos'
import { spISODate } from '~/utils/format'
import {
  passaNoFiltro,
  resultadoVazio,
  type ResultadoAcoesDividendos,
} from '~/utils/acoesDividendos'

// pego antes do await (o contexto do Nuxt some depois dele)
const cacheDaResposta = import.meta.server ? useResponseHeader('cache-control') : null
const { data } = await useAsyncData(
  'acoes-dividendos',
  () => $fetch<ResultadoAcoesDividendos>('/api/acoes-dividendos', { timeout: 25000 })
    .catch(() => resultadoVazio(spISODate())),
)
// ranking que não carregou ou veio incompleto não fica na borda (revisão da leva 2b, A3)
if (cacheDaResposta && (!data.value?.ok || data.value.incompleto)) cacheDaResposta.value = 'private, no-store'

const pacote = computed(() => data.value ?? resultadoVazio(spISODate()))
const faixasMeses = [
  { valor: 'todas', rotulo: 'Frequência' },
  { valor: 'mensal', rotulo: '10 meses ou mais' },
  { valor: 'alta', rotulo: '6 a 9 meses' },
  { valor: 'baixa', rotulo: 'Até 5 meses' },
] as const

const faixasDy = [
  { valor: 'todas', rotulo: 'Qualquer DY' },
  { valor: 'acima-8', rotulo: 'DY acima de 8%' },
  { valor: 'de-4-a-8', rotulo: 'DY de 4% a 8%' },
  { valor: 'abaixo-4', rotulo: 'DY abaixo de 4%' },
] as const

const route = useRoute()
const router = useRouter()
const meses = computed(() => faixasMeses.find(o => o.valor === route.query.meses)?.valor ?? 'todas')
const dy = computed(() => faixasDy.find(o => o.valor === route.query.dy)?.valor ?? 'todas')
const setor = computed(() => setores.value.find(n => n === route.query.setor) ?? '')
const filtros = computed(() => ({
  ...(meses.value !== 'todas' && { meses: meses.value }),
  ...(dy.value !== 'todas' && { dy: dy.value }),
  ...(setor.value && { setor: setor.value }),
}))
const link = computed(() => {
  const params = new URLSearchParams(filtros.value).toString()
  return ACOES_DIV_PATH + (params ? '?' + params : '')
})
function filtrar(chave: string, valor: string) {
  void router.replace({ query: { ...route.query, [chave]: valor && valor !== 'todas' ? valor : undefined } })
}

const setores = computed(() => {
  const nomes = new Set<string>()
  for (const linha of pacote.value.ranking) {
    if (linha.setor) nomes.add(linha.setor)
  }
  return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR'))
})

const lista = computed(() => pacote.value.ranking.filter((linha) => passaNoFiltro(linha, {
  meses: meses.value,
  dy: dy.value,
  setor: setor.value,
})))

const origin = useSiteOrigin()
const itemList = computed(() => {
  const itens = pacote.value.ranking
  if (!itens.length) return []
  return [{
    '@type': 'ItemList',
    name: 'Ações da B3 com dividend yield de 12 meses',
    numberOfItems: pacote.value.rankingTotal,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    ...(pacote.value.dataIso ? { dateModified: pacote.value.dataIso } : {}),
    itemListElement: itens.slice(0, 10).map((item) => ({
      '@type': 'ListItem',
      position: item.pos,
      name: `${item.ticker} - ${item.nome}`,
      url: `${origin}/asset/${item.ticker}`,
    })),
  }]
})

usePageSeo({
  title: ACOES_DIV_TITLE,
  description: ACOES_DIV_DESCRIPTION,
  path: ACOES_DIV_PATH,
  dateModified: computed(() => pacote.value.dataIso),
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Ações que pagam dividendos', path: ACOES_DIV_PATH },
  ],
  structuredData: itemList,
})

const opcoesSetor = computed(() => [{ valor: '', rotulo: 'Todos os setores' }, ...setores.value.map(nome => ({ valor: nome, rotulo: nome }))])
</script>

<template>
  <div>
    <CalcTopo rankings>{{ ACOES_DIV_H1 }}</CalcTopo>
    <RankPainel :titulo="ACOES_DIV_H1" :link="link" assunto="acoes-que-pagam-dividendos" :itens="podioDividendos(lista)"
      rotulo="DY em 12 meses" :data="lista[0]?.pregaoIso" :destino="lista.length ? link + '#lista' : undefined" acao="Ver lista"
      :nota="pacote.incompleto ? 'Alguns dados não chegaram. A lista pode estar incompleta.' : undefined">
      <template v-if="pacote.ranking.length" #filtro>
        <div class="adv__filtros">
          <RankFiltro rotulo="Meses com pagamento" :opcoes="faixasMeses" :model-value="meses" @update:model-value="filtrar('meses', $event)" />
          <RankFiltro rotulo="Dividend yield" :opcoes="faixasDy" :model-value="dy" @update:model-value="filtrar('dy', $event)" />
          <RankFiltro rotulo="Setor" :opcoes="opcoesSetor" :model-value="setor" @update:model-value="filtrar('setor', $event)" />
        </div>
      </template>
      <template #criterios>
        <p>{{ ACOES_DIV_SUBTITLE }}</p>
        <p>{{ ACOES_DIV_CRITERIO }}</p>
        <p>{{ ACOES_DIV_METODO }}</p>
        <p>{{ pacote.fonte }}</p>
      </template>
      <template #vazio>
        <p v-if="pacote.ranking.length">Nenhuma ação passa pelos filtros. <NuxtLink :to="ACOES_DIV_PATH">Limpar filtros</NuxtLink></p>
        <p v-else>Ranking indisponível no momento.</p>
      </template>
    </RankPainel>
    <RankLista v-if="lista.length" :key="link" v-slot="{ posicoes }" :itens="lista" titulo="Ações com dividendos">
      <AcoesDividendosLista :itens="lista" :posicoes="posicoes" />
    </RankLista>
    <CalcDuvidas :total="ACOES_DIV_FAQ.length">
      <NuFaqAccordion :items="ACOES_DIV_FAQ" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="[
      { href: '/acoes-que-pagam-dividendos-mensais', label: 'Pagamentos por mês' },
      { href: '/dividendos/agenda', label: 'Agenda de dividendos' },
      { href: '/calculadora/ir-dividendos-jcp', label: 'IR sobre dividendos e JCP' },
      { href: '/ranking/maiores-dividend-yield', label: 'Ranking de dividend yield' },
      { href: '/estudos/bolsa-2026', label: 'A bolsa em 2026, ação por ação' },
      { href: '/guias/acoes-fiis-dividendos-todo-mes', label: 'Guia de dividendos todo mês' },
    ]" />
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=ranking' }" />
  </div>
</template>

<style scoped>
.adv__filtros { display:flex; flex-wrap:wrap; gap:8px; width:100%; }
.adv__filtros select { min-width:0; max-width:min(100%,245px); }
@media(max-width:640px) {
  .adv__filtros { display:grid; grid-template-columns:1fr 1fr; width:calc(100% + 46px); margin-right:-46px; padding-right:0; }
  .adv__filtros select { width:100%; padding:0 5px; font-size:15px; }
  .adv__filtros select:last-child { grid-row:1; grid-column:1/-1; width:calc(100% - 50px); }
}
</style>
