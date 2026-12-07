<script setup lang="ts">
// /rankings/fiis — rankings só de FIIs. O filtro do hub continua em
// /rankings?classe=fiis. Sem cotação e data, a lista daquele critério some.
//
// Desenho novo (R1Rankings, 07/12/2026): o topo azul com o DY do 1º e a
// régua dos fundos, o seletor, as duas listas na tabela calma (DY e volume),
// a conversa, "Como as listas são feitas", as perguntas e os irmãos. O texto
// de antes continua todo na página: o subtítulo e os critérios em "Como", os
// atalhos e a lista de cada fundo (com dividendos, quanto rende e o ativo,
// RecorteLista) nas sanfonas do fim.
import type { VolumeLido } from '~/utils/rankingsRecorte'
import {
  candidatosFiis,
  recorteDyFiis,
  recorteLiquidezFiis,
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

definePageMeta({ azul: true, conversaPropria: true })

const vazio = {
  dy: recorteDyFiis(null),
  liquidez: recorteLiquidezFiis(null, null),
}

const { data: pacote, pending } = await useAsyncData('rankings-fiis', async () => {
  let rows: LinhaBruta[] = []
  try {
    const resp = await $fetch<{ data?: LinhaBruta[] }>(
      '/api/backend/rankings/top-dividend-yield?type=REIT&limit=100&min_cap=0',
      { headers: { Accept: 'application/json' }, timeout: 8000 },
    )
    rows = resp?.data ?? []
  } catch {
    rows = []
  }
  let volumes: Record<string, VolumeLido> | null = null
  const candidatos = candidatosFiis(rows)
  if (candidatos.length) {
    try {
      volumes = await $fetch<Record<string, VolumeLido>>('/api/volumes-tickers', {
        query: { tickers: candidatos.join(',') },
        timeout: 8000,
      })
    } catch {
      volumes = null
    }
  } else {
    volumes = {}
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
  { id: 'dy', recorte: dy.value, criterio: FIIS_RANK_CRITERIOS.dy, rotulo: 'DY em 12 meses', vazio: 'Nenhum FII deste recorte trouxe dividend yield, cotação e data de pregão.' },
  {
    id: 'volume',
    recorte: liquidez.value,
    criterio: FIIS_RANK_CRITERIOS.volume,
    rotulo: 'Volume do pregão',
    vazio: liquidez.value.indisponivel
      ? 'O volume do pregão não está disponível agora.'
      : 'Nenhum FII deste recorte trouxe volume financeiro com data de pregão.',
  },
])

// ————— o desenho novo —————
const linhasDy = computed(() => dy.value.itens.map(linhaDoRecorte))
const primeiro = computed(() => linhasDy.value[0] ?? null)
const pregao = computed(() => pregaoPorExtenso(dataIso.value))
const pe = (b: { recorte: { total: number; itens: unknown[] } }) => [
  b.recorte.total > b.recorte.itens.length ? `${b.recorte.itens.length} de ${b.recorte.total} que passam no critério.` : 'Só FIIs.',
  pregao.value ? `Atualizado depois do pregão de ${pregao.value}.` : '',
].filter(Boolean).join(' ')
const regua = computed(() => {
  const p = primeiro.value
  const valores = linhasDy.value.map((l) => l.bruto).filter((v): v is number => v != null)
  if (!p || valores.length < 2) return null
  return {
    valores,
    formato: formatoDaRegua('dy'),
    etiqueta: `${p.nome}, 1º · ${p.valor}`,
    etiquetaCurta: `${p.nome} · ${p.valor}`,
    rotulo: `Os ${valores.length} fundos da lista de dividend yield numa régua. ${p.nome} lidera com ${p.valor}.`,
  }
})
const comoItens = computed(() => [
  { termo: 'Dividend yield', texto: FIIS_RANK_CRITERIOS.dy },
  { termo: 'Volume', texto: FIIS_RANK_CRITERIOS.volume },
  ...blocos.value.filter((b) => b.recorte.fonte).map((b) => ({ termo: b.id === 'dy' ? 'Fonte do DY' : 'Fonte do volume', texto: `${b.recorte.fonte} Não é recomendação.` })),
])
const legenda = computed(() => {
  const p = primeiro.value
  if (!p) return null
  return { logo: p.ticker, forte: `${p.nome}, ${p.valor} a ${p.preco}.`, texto: pregao.value ? `É o 1º da lista no pregão de ${pregao.value}.` : 'É o 1º da lista de hoje.' }
})
const contexto = computed(() => ({
  rotulo: 'Este ranking',
  icone: 'rankings' as const,
  chat: {
    id: 'ranking:fiis', tipo: 'ranking', rotulo: 'Rankings de FIIs', rota: FIIS_RANK_PATH,
    texto: `Rankings de FIIs por dividend yield de 12 meses: ${linhasDy.value.slice(0, 10).map((l, i) => `${i + 1}º ${l.ticker} ${l.valor}`).join('; ')}.`,
  },
}))
const irmaos = irmaosDoRanking('fiis')
</script>

<template>
  <div class="rkf">
    <RankAzul
      rotulo="O primeiro dos rankings de FIIs"
      :trilha="[{ rotulo: 'Rankings', to: '/rankings' }, { rotulo: 'FIIs' }]"
      :titulo="FIIS_RANK_H1"
      :numero="primeiro ? partesDoNumero(primeiro.valor) : null"
      :rotulo-numero="primeiro ? `${primeiro.valor}, ${primeiro.nome}` : undefined"
      :logo="primeiro?.ticker ?? null"
      :frase="primeiro ? `é o dividend yield de 12 meses de ${primeiro.nome}, o maior entre os FIIs da lista.` : null"
      :regua="regua"
      :carregando="pending && !primeiro"
    />

    <div class="rkf__corpo">
      <RankSeletor atual="fiis" />

      <template v-for="(bloco, i) in blocos" :key="bloco.id">
        <RankCalma
          v-if="bloco.recorte.itens.length" class="rkf__lista" :class="{ 'rkf__lista--segunda': i > 0 }"
          :linhas="bloco.recorte.itens.map(linhaDoRecorte)" :rotulo="bloco.rotulo" rotulo-preco="Cotação"
          :pe="pe(bloco)" :titulo="bloco.recorte.rotulo"
        >
          <template #topo><h2 class="rkf__h2">{{ bloco.recorte.rotulo }}</h2></template>
        </RankCalma>
        <section v-else class="rkf__lista rkf__vazio" :class="{ 'rkf__lista--segunda': i > 0 }">
          <h2 class="rkf__h2">{{ bloco.recorte.rotulo }}</h2>
          <p>{{ bloco.vazio }}</p>
        </section>
      </template>

      <NuConversa
        class="rkf__conversa" variante="linha" :contexto="contexto" placeholder="Pergunte sobre estes FIIs"
        :exemplos="['Pergunte sobre estes FIIs', ...(primeiro ? [`Por que ${primeiro.nome} está em 1º?`] : [])]"
        :sugestoes="[{ texto: FIIS_RANK_FAQ[2]!.q }]"
      />

      <RankComo
        class="rkf__bloco" titulo="Como as listas são feitas"
        :intro="FIIS_RANK_SUBTITLE" :itens="comoItens" :conta="CONTA_DA_METRICA.dy" :legenda="legenda"
      />

      <RankPerguntas class="rkf__bloco">
        <NuFaqAccordion :items="FIIS_RANK_FAQ" />
      </RankPerguntas>

      <RankIrmaos class="rkf__bloco" :itens="irmaos" />

      <section class="rkf__bloco" aria-label="Mais sobre estes rankings">
        <p class="rkf__mais-titulo">Mais sobre estes rankings</p>
        <div class="rkf__mais-cartao">
          <RankSanfona v-for="bloco in blocos.filter((b) => b.recorte.itens.length)" :key="bloco.id" :titulo="`Cada fundo, com dividendos e quanto rende: ${bloco.rotulo.toLowerCase()}`" nivel="h3">
            <p>{{ bloco.criterio }}</p>
            <RecorteLista :itens="bloco.recorte.itens" />
          </RankSanfona>
          <RankSanfona titulo="Atalhos" nivel="h3">
            <div class="rkf__atalhos">
              <NuLinkSeta to="/fiis">O que é um fundo imobiliário</NuLinkSeta>
              <NuLinkSeta to="/ranking/maiores-dividend-yield?type=fiis">Ranking de dividend yield</NuLinkSeta>
              <NuLinkSeta to="/rankings">Todos os rankings</NuLinkSeta>
            </div>
          </RankSanfona>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.rkf { background: var(--nu-page); overflow-wrap: break-word; }
.rkf__corpo { display: flex; flex-direction: column; padding: 28px var(--nu-coluna) clamp(56px, 6vw, 80px); }
.rkf__lista { margin-top: 16px; }
.rkf__lista--segunda { margin-top: 28px; }
.rkf__h2 { margin: 0; padding: 14px 0; font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; line-height: 1.3; color: var(--nu-ink); }
.rkf__vazio { padding: 8px 24px 20px; background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); }
.rkf__vazio p { margin: 0; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.rkf__conversa { margin-top: 28px; }
.rkf__bloco { margin-top: 76px; }
.rkf__mais-titulo { margin: 0 0 18px; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rkf__mais-cartao { background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden; }
.rkf__mais-cartao > :first-child { border-top: 0; }
.rkf__mais-cartao :deep(.rsf__corpo) { max-width: none; }
.rkf__mais-cartao :deep(.rsf__corpo > p) { margin: 0 0 4px; }
.rkf__atalhos { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px 28px; }
.rkf__atalhos :deep(.nls) { margin: 0; }
@media (max-width: 1023px) {
  .rkf__corpo { padding-top: 16px; }
  .rkf__bloco { margin-top: 56px; }
  .rkf__mais-titulo { font-size: 22px; margin-bottom: 14px; }
}
</style>
