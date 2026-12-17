<script setup lang="ts">
// /rankings/small-caps — ações com valor de mercado abaixo do corte declarado.
// O número só entra se a base de tickers trouxer valor, cotação e data.
import type { LinhaBruta } from '~/utils/rankingsRecorte'
import { recorteSmallCaps, SMALL_CAPS_CORTE_TEXTO } from '~/utils/rankingsRecorte'
import {
  SMALL_CAPS_CRITERIO,
  SMALL_CAPS_DESCRIPTION,
  SMALL_CAPS_FAQ,
  SMALL_CAPS_H1,
  SMALL_CAPS_PATH,
  SMALL_CAPS_SUBTITLE,
  SMALL_CAPS_TITLE,
} from '~/content/seo/rankings-small-caps'

// No servidor, direto no backend (ver /fiis): pelo proxy local o timeout não vale.
const baseDoBackend = import.meta.server
  ? String(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api')
  : '/api/backend'

const { data: lista } = await useAsyncData('rankings-small-caps', async () => {
  try {
    const resp = await $fetch<{ data?: LinhaBruta[] }>(baseDoBackend + '/tickers-full', {
      headers: { Accept: 'application/json' },
      timeout: 20000,
      retry: 0,
    })
    return recorteSmallCaps(resp?.data ?? [])
  } catch {
    return recorteSmallCaps(null)
  }
}, { default: () => recorteSmallCaps(null) })

const recorte = computed(() => lista.value ?? recorteSmallCaps(null))
const origin = useSiteOrigin()
const itemList = computed(() => {
  const b = recorte.value
  if (!b.itens.length) return []
  return [{
    '@type': 'ItemList',
    name: b.rotulo.replace(/\.$/, ''),
    numberOfItems: b.itens.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    ...(b.dataIso ? { dateModified: b.dataIso } : {}),
    itemListElement: b.itens.slice(0, 10).map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `${item.ticker} - ${item.nome}`,
      url: `${origin}/asset/${item.ticker}`,
    })),
  }]
})

usePageSeo({
  title: SMALL_CAPS_TITLE,
  description: SMALL_CAPS_DESCRIPTION,
  path: SMALL_CAPS_PATH,
  dateModified: computed(() => recorte.value.dataIso),
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
    { name: 'Small caps', path: SMALL_CAPS_PATH },
  ],
  structuredData: itemList,
})
</script>

<template>
  <div>
    <CalcTopo rankings>{{ SMALL_CAPS_H1 }}</CalcTopo>
    <RankPainel :titulo="SMALL_CAPS_H1" :link="SMALL_CAPS_PATH" assunto="small-caps" :itens="podioRecorte(recorte.itens)"
      rotulo="Menor valor de mercado" :data="recorte.itens[0]?.dataIso"
      :destino="recorte.itens.length ? SMALL_CAPS_PATH + '#lista' : undefined" acao="Ver lista">
      <template #criterios>
        <p>{{ SMALL_CAPS_SUBTITLE }}</p>
        <p>{{ SMALL_CAPS_CRITERIO }}</p>
        <p>{{ recorte.fonte }}</p>
      </template>
      <template #vazio><p>Valor de mercado indisponível no momento.</p></template>
    </RankPainel>
    <RankLista v-if="recorte.itens.length" v-slot="{ posicoes }" :itens="recorte.itens" :titulo="`Abaixo de ${SMALL_CAPS_CORTE_TEXTO}`">
      <RecorteLista :itens="recorte.itens" :posicoes="posicoes" :rotulo="recorte.rotulo" />
    </RankLista>
    <CalcDuvidas :total="SMALL_CAPS_FAQ.length">
      <NuFaqAccordion :items="[...SMALL_CAPS_FAQ]" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="[{ href: '/glossario/small-caps', label: 'O que são small caps' }, { href: '/guias/small-caps-guia-completo', label: 'Guia de small caps' }, { href: '/rankings', label: 'Todos os rankings' }]" />
    <MercadoFecho integrado :primary="{ label: 'Criar conta grátis', gesto: 'resumo', comConta: '/assinar?quiz=1&de=ranking' }" />
  </div>
</template>
