<script setup lang="ts">
// /acoes-que-pagam-dividendos-mensais — meses com pagamento no histórico.
// 10 ou mais numa seção. 6 a 9 noutra. Sem o histórico, a ação não entra.
import {
  ACOES_DIV_ALTA_CRITERIO,
  ACOES_DIV_MENSAIS_CRITERIO,
  ACOES_DIV_MENSAIS_DESCRIPTION,
  ACOES_DIV_MENSAIS_FAQ,
  ACOES_DIV_MENSAIS_H1,
  ACOES_DIV_MENSAIS_PATH,
  ACOES_DIV_MENSAIS_SUBTITLE,
  ACOES_DIV_MENSAIS_TITLE,
  ACOES_DIV_PATH,
} from '~/content/seo/acoes-dividendos'
import { dataCurtaDividendo, resultadoVazio, type ResultadoAcoesDividendos } from '~/utils/acoesDividendos'
import { spISODate } from '~/utils/format'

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
const ate = computed(() => pacote.value.hoje ? dataCurtaDividendo(pacote.value.hoje) : '')
const origin = useSiteOrigin()
const itemList = computed(() => {
  const blocos = [
    { nome: 'Ações com pagamento de renda em 10 meses ou mais', itens: pacote.value.mensais },
    { nome: 'Ações com pagamento de renda em 6 a 9 meses', itens: pacote.value.alta },
  ].filter((b) => b.itens.length)
  return blocos.map((b) => ({
    '@type': 'ItemList',
    name: b.nome,
    numberOfItems: b.itens.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    ...(pacote.value.dataIso ? { dateModified: pacote.value.dataIso } : {}),
    itemListElement: b.itens.slice(0, 10).map((item) => ({
      '@type': 'ListItem',
      position: item.pos,
      name: `${item.ticker} - ${item.nome}`,
      url: `${origin}/dividendos/${item.ticker}`,
    })),
  }))
})

usePageSeo({
  title: ACOES_DIV_MENSAIS_TITLE,
  description: ACOES_DIV_MENSAIS_DESCRIPTION,
  path: ACOES_DIV_MENSAIS_PATH,
  dateModified: computed(() => pacote.value.dataIso),
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Ações que pagam dividendos', path: ACOES_DIV_PATH },
    { name: 'Pagamentos em muitos meses', path: ACOES_DIV_MENSAIS_PATH },
  ],
  structuredData: itemList,
})

const route = useRoute()
const opcoes = [{ valor: 'mensais', rotulo: '10 meses ou mais' }, { valor: 'alta', rotulo: '6 a 9 meses' }]
const grupo = computed(() => route.query.faixa === 'alta' ? 'alta' : 'mensais')
const lista = computed(() => pacote.value[grupo.value])
const link = computed(() => ACOES_DIV_MENSAIS_PATH + (grupo.value === 'alta' ? '?faixa=alta' : ''))
</script>

<template>
  <div>
    <CalcTopo rankings>{{ ACOES_DIV_MENSAIS_H1 }}</CalcTopo>
    <RankPainel :titulo="ACOES_DIV_MENSAIS_H1" :link="link" assunto="acoes-que-pagam-dividendos-mensais"
      :itens="podioDividendos(lista, true)" rotulo="Meses com pagamento em 365 dias"
      :destino="lista.length ? link + '#lista' : undefined" acao="Ver lista"
      :nota="pacote.incompleto ? 'A lista pode estar incompleta.' : 'O período pode incluir partes de 13 meses.'">
      <template #filtro>
        <RankFiltro rotulo="Meses com pagamento" :opcoes="opcoes" :model-value="grupo"
          @update:model-value="$router.replace({ query: { ...route.query, faixa: $event === 'alta' ? 'alta' : undefined } })" />
      </template>
      <template #criterios>
        <p>{{ ACOES_DIV_MENSAIS_SUBTITLE }}</p>
        <p>{{ ACOES_DIV_MENSAIS_CRITERIO }}</p>
        <p>{{ ACOES_DIV_ALTA_CRITERIO }}</p>
        <p>{{ pacote.fonte }}</p>
      </template>
      <template #vazio><p>{{ pacote.ok ? 'Nenhum pagamento nesta faixa.' : 'Histórico indisponível no momento.' }}</p></template>
    </RankPainel>
    <RankLista v-if="lista.length" :key="grupo" v-slot="{ posicoes }" :itens="lista" :titulo="'Pagamentos até ' + ate">
      <div v-for="opcao in opcoes" v-show="grupo === opcao.valor" :key="opcao.valor">
        <AcoesDividendosLista mensal :itens="opcao.valor === 'alta' ? pacote.alta : pacote.mensais" :posicoes="posicoes" />
      </div>
    </RankLista>
    <CalcDuvidas :total="ACOES_DIV_MENSAIS_FAQ.length">
      <NuFaqAccordion :items="ACOES_DIV_MENSAIS_FAQ" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="[
      { href: '/acoes-que-pagam-dividendos', label: 'Ações por dividend yield' },
      { href: '/dividendos/agenda', label: 'Agenda de dividendos' },
      { href: '/calculadora/ir-dividendos-jcp', label: 'IR sobre dividendos e JCP' },
      { href: '/ranking/maiores-dividend-yield', label: 'Ranking de dividend yield' },
      { href: '/guias/acoes-fiis-dividendos-todo-mes', label: 'Guia de dividendos todo mês' },
    ]" />
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=ranking' }" />
  </div>
</template>
