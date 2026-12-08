<script setup lang="ts">
// /imposto-de-renda/{TICKER} — como declarar o papel no IR, para os 50
// tickers mais líquidos de PRECO_TETO_FICHA. Fora da lista: 404.
// O texto legal reusa a calculadora, /quanto-rende e /dividendos.
// O tipo de Bens e Direitos cita o manual da Receita, sem código numérico.

const TICKER_RE = /^[A-Z][A-Z0-9]{3}\d{1,2}$/

definePageMeta({
  azul: true,
  middleware: [
    (to) => {
      const raw = String(to.params.ticker ?? '')
      const upper = raw.toUpperCase()
      if (!TICKER_RE.test(upper) || !tickerNaListaImpostoRenda(upper)) {
        return abortNavigation(createError({ statusCode: 404, statusMessage: 'Ativo não encontrado' }))
      }
      if (raw !== upper) {
        return navigateTo({ path: `/imposto-de-renda/${upper}`, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
      }
    },
  ],
})

const route = useRoute()
const ticker = String(route.params.ticker ?? '').toUpperCase()
proverSobreDoContexto(ticker)
const { data, error } = await useImpostoRendaTicker(ticker)

const renamedTo = renamedTargetOfError(error.value)
if (renamedTo) {
  const pagina = renamedRotaOfError(error.value) === 'asset' ? 'asset' : 'imposto-de-renda'
  await navigateTo(
    { path: `/${pagina}/${renamedTo}`, query: { ...route.query, de: ticker } },
    { redirectCode: 301, replace: true },
  )
} else if (error.value || !data.value) {
  const err = error.value as { statusCode?: number, statusMessage?: string, data?: unknown } | null
  const status = err?.statusCode
  if (status === 410) {
    throw createError({
      statusCode: 410,
      statusMessage: err?.statusMessage || delistedMessage(ticker, null),
      data: err?.data ?? { ticker, delistedAt: null },
      fatal: true,
    })
  }
  throw createError({
    statusCode: status === 404 ? 404 : 503,
    statusMessage: status === 404 ? `Ativo ${ticker} não encontrado` : 'Dados temporariamente indisponíveis',
    fatal: true,
  })
}

const pacote = computed(() => data.value!)
const ir = computed(() => pacote.value.pagina)
const resto = computed(() => ir.value.secoes.filter((s) => s.id !== 'bens'))
const bens = computed(() => ir.value.secoes.find((s) => s.id === 'bens') ?? null)
const faqTone = computed<'cream' | 'white'>(() => (resto.value.length % 2 === 0 ? 'white' : 'cream'))
const linksTone = computed<'cream' | 'white'>(() => (faqTone.value === 'cream' ? 'white' : 'cream'))

if (data.value) {
  usePageSeo({
    title: ir.value.seo.title,
    description: ir.value.seo.description,
    path: `/imposto-de-renda/${ticker}`,
    dateModified: pacote.value.dataDate,
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: ticker, path: `/asset/${ticker}` },
      { name: 'Imposto de Renda', path: `/imposto-de-renda/${ticker}` },
    ],
  })
}
</script>

<template>
  <div v-if="data" class="ir-t">
    <!-- o topo azul curto das páginas de leitura (LeituraTopo): a trilha diz a classe e o papel, o H1 e o dek de sempre -->
    <LeituraTopo :rotulo="`Como declarar ${ticker} no IR`" :trilha="[{ rotulo: ir.classeRotulo }, { rotulo: ticker }]" dek="Ficha, rendimentos e ganho de capital, com a regra que o site já cita e os proventos que a base registra.">
      <template #titulo>Como declarar {{ ticker }} no IR.</template>
      <p class="ir-t__aviso">{{ ir.aviso }}</p>
    </LeituraTopo>

    <CalcSplit v-if="bens" tone="white">
      <template #title>{{ bens.titulo }}</template>
      <div v-revelar class="ir-t__prose">
        <p v-for="(paragrafo, i) in bens.paragrafos" :key="`bens-${i}`">
          <template v-for="(trecho, j) in paragrafo" :key="`bens-${i}-${j}`">
            <NuxtLink v-if="trecho.href && trecho.href.startsWith('/')" :to="trecho.href">{{ trecho.texto }}</NuxtLink>
            <a v-else-if="trecho.href" :href="trecho.href" target="_blank" rel="noopener noreferrer">{{ trecho.texto }}</a>
            <template v-else>{{ trecho.texto }}</template>
          </template>
        </p>
      </div>
    </CalcSplit>

    <CalcBand tone="cream" :title="ir.proventos.titulo">
      <template #dek>
        <p v-if="ir.proventos.nota">{{ ir.proventos.nota }}</p>
      </template>
      <div v-revelar class="ir-t__tabela">
        <NuTabelaCartao
          v-if="ir.proventos.linhas.length"
          :colunas="ir.proventos.colunas.map((c, j, todas) => (todas.length === 3 && j === 1 ? { rotulo: c, celular: 2 } : { rotulo: c, num: j === todas.length - 1 }))"
          :numeros="false"
          :linhas="ir.proventos.linhas"
        />
        <p v-else class="ir-t__vazio">{{ ir.proventos.vazio }}</p>
      </div>
    </CalcBand>

    <CalcSplit v-for="(s, i) in resto" :key="s.id" :tone="i % 2 === 0 ? 'white' : 'cream'">
      <template #title>{{ s.titulo }}</template>
      <div v-revelar class="ir-t__prose">
        <p v-for="(paragrafo, pi) in s.paragrafos" :key="`${s.id}-${pi}`">
          <template v-for="(trecho, j) in paragrafo" :key="`${s.id}-${pi}-${j}`">
            <NuxtLink v-if="trecho.href && trecho.href.startsWith('/')" :to="trecho.href">{{ trecho.texto }}</NuxtLink>
            <a v-else-if="trecho.href" :href="trecho.href" target="_blank" rel="noopener noreferrer">{{ trecho.texto }}</a>
            <template v-else>{{ trecho.texto }}</template>
          </template>
        </p>
      </div>
    </CalcSplit>

    <CalcSplit :tone="faqTone" wide>
      <template #title>Perguntas sobre declarar {{ ticker }}.</template>
      <NuFaqAccordion :items="ir.faq" :surface="faqTone === 'cream' ? 'white' : undefined" />
    </CalcSplit>

    <CalcBand :tone="linksTone" title="Continue a leitura.">
      <ul class="nu-grade-cartoes ir-t__links">
        <li><NuCartaoLink :to="`/dividendos/${ticker}`" :titulo="`Dividendos de ${ticker}`" texto="Histórico, datas e o dividend yield na página de proventos." tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink to="/calculadora/imposto-renda" titulo="Calculadora de imposto de renda" texto="Swing trade, day trade, isenção de R$ 20 mil e o DARF 6015." tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink to="/jcp" titulo="Juros sobre capital próprio" texto="O que é JCP, a diferença para o dividendo e a retenção de 17,5% desde 2026." tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink :to="`/asset/${ticker}`" :titulo="`Página de ${ticker}`" texto="Cotação, fundamentos e o histórico de proventos no ativo." tag="h3" acao="Abrir" /></li>
      </ul>
    </CalcBand>
    <NuPeMeta :fontes="[ir.aviso]" fim regua />
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): o aviso do topo é texto (sem caixa); a prosa alinha
   com o título do CalcSplit; a tabela é o cartão da base (número à direita, presa no
   celular); os links são o NuCartaoLink; o aviso do fim é o NuPeMeta, com respiro. */
.ir-t { min-width: 0; }
.ir-t__aviso { margin: 0; max-width: 640px; color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.45; }
.ir-t__prose { max-width: 72ch; margin: 24px auto 0; min-width: 0; }
@media (min-width: 1024px) { .ir-t__prose { margin-top: 0; } }
.ir-t__prose p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); line-height: 1.6; overflow-wrap: anywhere; }
.ir-t__prose p:last-child { margin-bottom: 0; }
.ir-t__prose a {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
}
.ir-t__prose a:hover { text-decoration-color: currentColor; }
.ir-t__tabela { margin-top: clamp(24px, 3vw, 36px); min-width: 0; }
/* entre 641 e 760 rola com a data presa; no celular é linha de lista (o tipo desce para baixo do valor) */
@media (min-width: 641px) and (max-width: 760px) { .ir-t__tabela :deep(.nu-tabela) :is(th, td) { white-space: nowrap; } }
.ir-t__vazio { max-width: 72ch; margin: 0 auto; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); line-height: 1.6; overflow-wrap: anywhere; }
.ir-t__links { max-width: 1080px; margin: clamp(28px, 3vw, 40px) auto 0; }
</style>
