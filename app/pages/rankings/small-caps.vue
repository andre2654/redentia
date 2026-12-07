<script setup lang="ts">
// /rankings/small-caps — ações com valor de mercado abaixo do corte declarado.
// O número só entra se a base de tickers trouxer valor, cotação e data.
//
// Desenho novo (R1Rankings, 07/12/2026): o topo azul com quantas ações passam
// no corte e a régua do valor de mercado delas, o seletor, a tabela calma
// (dez linhas e "Ver os 50", todas no HTML), a conversa, "Como a lista é
// feita", as perguntas e os irmãos. O texto de antes continua: o subtítulo e o
// critério em "Como", a fonte no pé da tabela, os atalhos e a lista de cada
// ação (RecorteLista, com dividendos e quanto rende) nas sanfonas do fim.
import type { LinhaBruta } from '~/utils/rankingsRecorte'
import { recorteSmallCaps } from '~/utils/rankingsRecorte'
import {
  SMALL_CAPS_CRITERIO,
  SMALL_CAPS_DESCRIPTION,
  SMALL_CAPS_FAQ,
  SMALL_CAPS_H1,
  SMALL_CAPS_PATH,
  SMALL_CAPS_SUBTITLE,
  SMALL_CAPS_TITLE,
} from '~/content/seo/rankings-small-caps'

definePageMeta({ azul: true, conversaPropria: true })

const { data: lista, pending } = await useAsyncData('rankings-small-caps', async () => {
  try {
    const resp = await $fetch<{ data?: LinhaBruta[] }>('/api/backend/tickers-full', {
      headers: { Accept: 'application/json' },
      timeout: 20000,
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

// ————— o desenho novo —————
const linhas = computed(() => recorte.value.itens.map(linhaDoRecorte))
const primeiro = computed(() => linhas.value[0] ?? null)
const pregao = computed(() => pregaoPorExtenso(recorte.value.dataIso))
const total = computed(() => recorte.value.total)
const nf0 = new Intl.NumberFormat('pt-BR')
const regua = computed(() => {
  const p = primeiro.value
  const valores = linhas.value.map((l) => l.bruto).filter((v): v is number => v != null)
  if (!p || valores.length < 2) return null
  return {
    valores,
    formato: formatoDaRegua('dinheiro'),
    etiqueta: `${p.nome}, 1º · ${p.valor}`,
    etiquetaCurta: `${p.nome} · ${p.valor}`,
    rotulo: `As ${valores.length} ações da lista numa régua de valor de mercado. A 1ª, ${p.nome}, vale ${p.valor}.`,
  }
})
const pe = computed(() => [
  recorte.value.total > recorte.value.itens.length ? `${recorte.value.itens.length} de ${recorte.value.total} ações que passam no corte.` : 'Só ações.',
  pregao.value ? `Atualizado depois do pregão de ${pregao.value}.` : '',
].filter(Boolean).join(' '))
const comoItens = computed(() => [
  { termo: 'O corte', texto: SMALL_CAPS_CRITERIO },
  ...(recorte.value.fonte ? [{ termo: 'A fonte', texto: `${recorte.value.fonte} Não é recomendação.` }] : []),
])
const legenda = computed(() => {
  const p = primeiro.value
  if (!p) return null
  return { logo: p.ticker, forte: `${p.nome}, ${p.valor} a ${p.preco}.`, texto: 'É a 1ª da lista, ordenada pelo valor de mercado.' }
})
const contexto = computed(() => ({
  rotulo: 'Este ranking',
  icone: 'rankings' as const,
  chat: {
    id: 'ranking:small-caps', tipo: 'ranking', rotulo: 'Small caps', rota: SMALL_CAPS_PATH,
    texto: `Small caps (valor de mercado abaixo de R$ 2 bilhões): ${linhas.value.slice(0, 10).map((l, i) => `${i + 1}º ${l.ticker} ${l.valor}`).join('; ')}.`,
  },
}))
const irmaos = irmaosDoRanking('small-caps')
</script>

<template>
  <div class="rksm">
    <RankAzul
      rotulo="As small caps de hoje"
      :trilha="[{ rotulo: 'Rankings', to: '/rankings' }, { rotulo: 'Small caps' }]"
      :titulo="SMALL_CAPS_H1"
      :numero="total ? partesDoNumero(nf0.format(total)) : null"
      :rotulo-numero="total ? `${nf0.format(total)} ações` : undefined"
      :logo="null"
      :frase="total ? `ações da B3 valem menos de R$ 2 bilhões na bolsa, pela base de hoje.` : null"
      :regua="regua"
      :carregando="pending && !total"
    />

    <div class="rksm__corpo">
      <RankSeletor atual="small-caps" />

      <RankCalma
        v-if="linhas.length" class="rksm__lista" :linhas="linhas" rotulo="Valor de mercado" rotulo-preco="Cotação"
        :pe="pe" :titulo="recorte.rotulo"
      >
        <template #topo><h2 class="rksm__h2">{{ recorte.rotulo }}</h2></template>
      </RankCalma>
      <section v-else class="rksm__lista rksm__vazio">
        <h2 class="rksm__h2">{{ recorte.rotulo }}</h2>
        <p>O valor de mercado deste recorte não está disponível agora.</p>
      </section>

      <NuConversa
        class="rksm__conversa" variante="linha" :contexto="contexto" placeholder="Pergunte sobre estas empresas"
        :exemplos="['Pergunte sobre estas empresas', ...(primeiro ? [`O que faz ${primeiro.nome}?`] : [])]"
        :sugestoes="SMALL_CAPS_FAQ[0] ? [{ texto: SMALL_CAPS_FAQ[0].q }] : false"
      />

      <RankComo
        class="rksm__bloco" titulo="Como a lista é feita"
        :intro="SMALL_CAPS_SUBTITLE" :itens="comoItens" :legenda="legenda"
      />

      <RankPerguntas class="rksm__bloco">
        <NuFaqAccordion :items="SMALL_CAPS_FAQ" />
      </RankPerguntas>

      <RankIrmaos class="rksm__bloco" :itens="irmaos" />

      <section class="rksm__bloco" aria-label="Mais sobre esta lista">
        <p class="rksm__mais-titulo">Mais sobre esta lista</p>
        <div class="rksm__mais-cartao">
          <RankSanfona v-if="recorte.itens.length" titulo="Cada empresa, com dividendos e quanto rende" nivel="h3">
            <p>{{ SMALL_CAPS_CRITERIO }}</p>
            <RecorteLista :itens="recorte.itens" />
          </RankSanfona>
          <RankSanfona titulo="Atalhos" nivel="h3">
            <div class="rksm__atalhos">
              <NuLinkSeta to="/rankings">Todos os rankings</NuLinkSeta>
              <NuLinkSeta to="/glossario/small-caps">Verbete de small caps</NuLinkSeta>
              <NuLinkSeta to="/guias/small-caps-guia-completo">Guia de small caps</NuLinkSeta>
            </div>
          </RankSanfona>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.rksm { background: var(--nu-page); overflow-wrap: break-word; }
.rksm__corpo { display: flex; flex-direction: column; padding: 28px var(--nu-coluna) clamp(56px, 6vw, 80px); }
.rksm__lista { margin-top: 16px; }
.rksm__h2 { margin: 0; padding: 14px 0; font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; line-height: 1.3; color: var(--nu-ink); }
.rksm__vazio { padding: 8px 24px 20px; background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); }
.rksm__vazio p { margin: 0; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.rksm__conversa { margin-top: 28px; }
.rksm__bloco { margin-top: 76px; }
.rksm__mais-titulo { margin: 0 0 18px; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rksm__mais-cartao { background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden; }
.rksm__mais-cartao > :first-child { border-top: 0; }
.rksm__mais-cartao :deep(.rsf__corpo) { max-width: none; }
.rksm__mais-cartao :deep(.rsf__corpo > p) { margin: 0 0 4px; }
.rksm__atalhos { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px 28px; }
.rksm__atalhos :deep(.nls) { margin: 0; }
@media (max-width: 1023px) {
  .rksm__corpo { padding-top: 16px; }
  .rksm__bloco { margin-top: 56px; }
  .rksm__mais-titulo { font-size: 22px; margin-bottom: 14px; }
}
</style>
