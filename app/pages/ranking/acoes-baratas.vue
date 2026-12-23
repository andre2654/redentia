<script setup lang="ts">
/**
 * /ranking/acoes-baratas — hub indexável das listas em que "barata" é a
 * cotação abaixo da fórmula (Graham, Bazin) ou P/VP baixo. A lista compacta
 * reusa useRanking e RankTable. Sem número da API, a lista não aparece.
 */
import { RANKINGS } from '~/content/rankings/registry'
import {
  ACOES_BARATAS_DESCRIPTION,
  ACOES_BARATAS_FAQ,
  ACOES_BARATAS_H1,
  ACOES_BARATAS_INTRO,
  ACOES_BARATAS_LINKS,
  ACOES_BARATAS_NOTA,
  ACOES_BARATAS_PATH,
  acoesBaratasTitulo,
} from '~/content/seo/acoes-baratas'
import type { RankingRowApi, RankingColumnKey } from '~/types/rankings'
import { topoDaLista } from '~/utils/topoDaLista'

type Topo = { rows: RankingRowApi[]; columns: RankingColumnKey[] } | null
const grahamMeta = RANKINGS['mais-baratas-graham']!
const bazinMeta = RANKINGS['mais-baratas-bazin']!
// Bindings de topo: ref dentro de objeto comum não desempacota no template.
const { rows: grahamRows, columns: grahamColumns } = useRanking(grahamMeta)
const { rows: bazinRows, columns: bazinColumns } = useRanking(bazinMeta)
const topoGraham = computed<Topo>(() => topoDaLista(grahamRows.value, grahamColumns.value))
const topoBazin = computed<Topo>(() => topoDaLista(bazinRows.value, bazinColumns.value))

usePageSeo({
  title: acoesBaratasTitulo(useAnoDaEdicao()),
  description: ACOES_BARATAS_DESCRIPTION,
  path: ACOES_BARATAS_PATH,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
    { name: 'Ações baratas', path: ACOES_BARATAS_PATH },
  ],
})

const route = useRoute()
const opcoes = [{ valor: 'graham', rotulo: 'Graham' }, { valor: 'bazin', rotulo: 'Bazin' }]
const bazin = computed(() => route.query.metodo === 'bazin')
const topo = computed(() => bazin.value ? topoBazin.value : topoGraham.value)
const link = computed(() => ACOES_BARATAS_PATH + (bazin.value ? '?metodo=bazin' : ''))
</script>

<template>
  <div>
    <CalcTopo rankings>{{ ACOES_BARATAS_H1 }}</CalcTopo>
    <RankPainel :titulo="ACOES_BARATAS_H1" :link="link" :assunto="bazin ? 'mais-baratas-bazin' : 'acoes-baratas'"
      :itens="podioRanking(topo?.rows ?? [], 'upsidePct')" metrica="upsidePct" rotulo="Diferença sobre a cotação" :data="topo?.rows[0]?.price_date"
      :nota="ACOES_BARATAS_NOTA" :destino="topo ? link + '#lista' : undefined" acao="Comparar ações">
      <template #filtro>
        <RankFiltro rotulo="Escolher fórmula" :opcoes="opcoes" :model-value="bazin ? 'bazin' : 'graham'"
          @update:model-value="$router.replace({ query: { ...route.query, metodo: $event === 'bazin' ? 'bazin' : undefined } })" />
      </template>
      <template #criterios><p>{{ ACOES_BARATAS_INTRO }}</p></template>
    </RankPainel>
    <RankLista v-if="topo" :key="link" v-slot="{ posicoes }" :itens="topo.rows" :titulo="bazin ? 'Método Bazin' : 'Fórmula de Graham'">
      <div v-show="!bazin">
        <RankTable v-if="topoGraham" compacta :posicoes="posicoes" :rows="topoGraham.rows" :columns="topoGraham.columns" :primary="grahamMeta.primaryMetric" />
        <p class="rks__seguir"><NuLinkSeta to="/ranking/mais-baratas-graham">Ver a lista de Graham</NuLinkSeta></p>
      </div>
      <div v-show="bazin">
        <RankTable v-if="topoBazin" compacta :posicoes="posicoes" :rows="topoBazin.rows" :columns="topoBazin.columns" :primary="bazinMeta.primaryMetric" />
        <p class="rks__seguir"><NuLinkSeta to="/ranking/mais-baratas-bazin">Ver a lista de Bazin</NuLinkSeta></p>
      </div>
    </RankLista>
    <CalcDuvidas :total="ACOES_BARATAS_FAQ.length">
      <NuFaqAccordion :items="[...ACOES_BARATAS_FAQ]" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="ACOES_BARATAS_LINKS.filter(l => l.to !== '/ranking/mais-baratas-' + (bazin ? 'bazin' : 'graham')).map(l => ({ href: l.to, label: l.title }))" />
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=ranking' }" />
  </div>
</template>
