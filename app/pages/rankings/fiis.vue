<script setup lang="ts">
// /rankings/fiis — rankings só de FIIs. O filtro do hub continua em
// /rankings?classe=fiis. Sem cotação e data, a lista daquele critério some.
import type { VolumeLido } from '~/utils/rankingsRecorte'
import {
  candidatosFiis,
  recorteDyFiis,
  recorteLiquidezFiis,
  volumesDasLinhas,
  type LinhaBruta,
} from '~/utils/rankingsRecorte'
import {
  FIIS_RANK_CRITERIOS,
  FIIS_RANK_DESCRIPTION,
  FIIS_RANK_FAQ,
  FIIS_RANK_H1,
  FIIS_RANK_PATH,
  FIIS_RANK_SUBTITLE,
  FIIS_RANK_TITLE,
} from '~/content/seo/rankings-fiis'

const vazio = {
  dy: recorteDyFiis(null),
  liquidez: recorteLiquidezFiis(null, null),
}

// No servidor, direto no backend (ver /fiis): pelo proxy local o timeout não vale.
const baseDoBackend = import.meta.server
  ? String(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api')
  : '/api/backend'

// Resposta degradada (lista ou volumes que falharam) não fica na borda: sai sem
// cache compartilhado, como a Preço Teto (auditoria 17/12/2026, fecho da leva 2a).
// O ref é pego antes de qualquer await (contexto do Nuxt ainda presente).
const cacheDaResposta = import.meta.server ? useResponseHeader('cache-control') : null
const degradada = () => { if (cacheDaResposta) cacheDaResposta.value = 'private, no-store' }

const { data: pacote } = await useAsyncData('rankings-fiis', async () => {
  let rows: LinhaBruta[] = []
  try {
    const resp = await $fetch<{ data?: LinhaBruta[] }>(
      baseDoBackend + '/rankings/top-dividend-yield?type=REIT&limit=100&min_cap=0',
      { headers: { Accept: 'application/json' }, timeout: 8000, retry: 0 },
    )
    rows = resp?.data ?? []
  } catch {
    rows = []
    degradada()
  }
  let volumes: Record<string, VolumeLido> | null = null
  // Com o volume na própria linha (backend da leva 2b, #74), nenhum pedido a mais;
  // sem ele, /tickers/{t} só dos que faltam (backend antigo: todos, como antes).
  const { volumes: daLinha, faltam } = volumesDasLinhas(rows, candidatosFiis(rows))
  if (faltam.length) {
    try {
      const lidos = await $fetch<Record<string, VolumeLido>>('/api/volumes-tickers', {
        query: { tickers: faltam.join(',') },
        timeout: 8000,
      })
      volumes = { ...daLinha, ...lidos }
    } catch {
      volumes = null
      degradada()
    }
  } else {
    volumes = daLinha
  }
  return {
    dy: recorteDyFiis(rows),
    liquidez: recorteLiquidezFiis(rows, volumes),
  }
}, { default: () => vazio })

const dy = computed(() => pacote.value?.dy ?? vazio.dy)
const liquidez = computed(() => pacote.value?.liquidez ?? vazio.liquidez)

const dataIso = computed(() => [dy.value.dataIso, liquidez.value.dataIso]
  .filter((d): d is string => !!d)
  .sort()
  .at(-1) ?? null)

const origin = useSiteOrigin()
const itemLists = computed(() => [dy.value, liquidez.value]
  .filter((b) => b.itens.length)
  .map((b) => ({
    '@type': 'ItemList',
    name: b.rotulo.replace(/\.$/, ''),
    numberOfItems: b.itens.length,
    itemListOrder: b.ordem === 'asc'
      ? 'https://schema.org/ItemListOrderAscending'
      : 'https://schema.org/ItemListOrderDescending',
    ...(b.dataIso ? { dateModified: b.dataIso } : {}),
    itemListElement: b.itens.slice(0, 10).map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `${item.ticker} - ${item.nome}`,
      url: `${origin}/asset/${item.ticker}`,
    })),
  })))

usePageSeo({
  title: FIIS_RANK_TITLE,
  description: FIIS_RANK_DESCRIPTION,
  path: FIIS_RANK_PATH,
  dateModified: dataIso,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
    { name: 'Rankings de FIIs', path: FIIS_RANK_PATH },
  ],
  structuredData: itemLists,
})

const blocos = computed(() => [
  { id: 'dy', recorte: dy.value, criterio: FIIS_RANK_CRITERIOS.dy, vazio: 'Nenhum FII deste recorte trouxe dividend yield, cotação e data de pregão.' },
  {
    id: 'volume',
    recorte: liquidez.value,
    criterio: FIIS_RANK_CRITERIOS.volume,
    vazio: liquidez.value.indisponivel
      ? 'O volume do pregão não está disponível agora.'
      : 'Nenhum FII deste recorte trouxe volume financeiro com data de pregão.',
  },
])

const route = useRoute()
const opcoes = [{ valor: 'dy', rotulo: 'Renda' }, { valor: 'volume', rotulo: 'Volume' }]
const ativo = computed(() => blocos.value[route.query.por === 'volume' ? 1 : 0]!)
const link = computed(() => FIIS_RANK_PATH + (ativo.value.id === 'volume' ? '?por=volume' : ''))
</script>

<template>
  <div>
    <CalcTopo rankings>{{ FIIS_RANK_H1 }}</CalcTopo>
    <RankPainel :titulo="FIIS_RANK_H1" :link="link" assunto="fiis" :filtro="ativo.id" :itens="podioRecorte(ativo.recorte.itens)"
      :rotulo="ativo.id === 'volume' ? 'Volume financeiro' : 'DY em 12 meses'" :data="ativo.recorte.itens[0]?.dataIso"
      :nota="ativo.id === 'volume' ? 'Entre os fundos do ranking de dividend yield.' : undefined"
      :destino="ativo.recorte.itens.length ? link + '#lista' : undefined" acao="Ver lista">
      <template #filtro>
        <RankFiltro rotulo="Ordenar fundos por" :model-value="ativo.id" :opcoes="opcoes"
          @update:model-value="$router.replace({ query: { ...route.query, por: $event === 'volume' ? 'volume' : undefined } })" />
      </template>
      <template #criterios>
        <p>{{ FIIS_RANK_SUBTITLE }}</p>
        <p>{{ ativo.criterio }}</p>
        <p>{{ ativo.recorte.fonte }}</p>
      </template>
      <template #vazio><p>{{ ativo.vazio }}</p></template>
    </RankPainel>
    <RankLista v-if="ativo.recorte.itens.length" :key="ativo.id" v-slot="{ posicoes }" :itens="ativo.recorte.itens" :titulo="ativo.id === 'dy' ? 'Fundos por rendimento' : 'Fundos por volume'">
      <div v-for="bloco in blocos" v-show="ativo.id === bloco.id" :key="bloco.id">
        <RecorteLista v-if="bloco.recorte.itens.length" :itens="bloco.recorte.itens" :posicoes="posicoes" :rotulo="bloco.recorte.rotulo" />
      </div>
    </RankLista>
    <CalcDuvidas :total="FIIS_RANK_FAQ.length">
      <NuFaqAccordion :items="[...FIIS_RANK_FAQ]" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="[{ href: '/fiis', label: 'Guia de FIIs' }, { href: '/ranking/maiores-dividend-yield?type=fiis', label: 'Dividend yield de FIIs' }, { href: '/rankings', label: 'Todos os rankings' }]" />
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=ranking' }" />
  </div>
</template>
