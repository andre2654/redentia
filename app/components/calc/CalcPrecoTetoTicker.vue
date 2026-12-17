<script setup lang="ts">
/**
 * /calculadora/preco-teto/{TICKER}. SSR com a cotação, Bazin, Graham, P/L
 * setorial, VPA e a média da calculadora. FAQPage sai do NuFaqAccordion.
 * BreadcrumbList sai do usePageSeo. Canonical é o path em maiúsculas, sem
 * query: https://aportou.com.br/calculadora/preco-teto/{TICKER}.
 *
 * Robots: o conjunto indexável (cliques + lotes abertos) omite a meta.
 * O resto segue noindex, follow. Estas URLs não têm X-Robots-Tag próprio.
 */
import { modificacaoPrecoTeto, robotsDePrecoTeto } from '~/content/seo/preco-teto-indexaveis'

const route = useRoute()
const ticker = String(route.params.metodo ?? '').toUpperCase()
const { data, error } = await usePrecoTetoTicker(ticker)

const renamedTo = renamedTargetOfError(error.value)
if (renamedTo) {
  await navigateTo(
    { path: `/calculadora/preco-teto/${renamedTo}`, query: { ...route.query, de: ticker } },
    { redirectCode: 301, replace: true },
  )
} else if (error.value || !data.value) {
  const err = error.value as { statusCode?: number; statusMessage?: string; data?: unknown } | null
  const status = err?.statusCode
  if (status === 410) {
    throw createError({
      statusCode: 410,
      statusMessage: err?.statusMessage || delistedMessage(ticker, null),
      data: err?.data ?? { ticker, delistedAt: null },
      fatal: true,
    })
  }
  const codigo = status === 404 ? 404 : 503
  if (import.meta.server) setResponseStatus(codigo)
  useSeoMeta({
    title: 'Preço teto de ' + ticker + ' indisponível',
    robots: codigo === 404 ? 'noindex, follow' : undefined,
  })
}

const semCobertura = computed(() => error.value?.statusCode === 404)
function repetir() {
  window.location.reload()
}

const view = computed(() => data.value!)

const trilha = computed(() => {
  const v = data.value
  if (!v) return []
  return [
    { name: 'Home', path: '/' },
    { name: 'Calculadoras', path: '/calculadoras' },
    { name: 'Preço Teto', path: '/calculadora/preco-teto' },
    { name: v.ticker, path: `/calculadora/preco-teto/${v.ticker}` },
  ]
})
const veja = computed(() => linksVejaTambem({
  pagina: 'preco-teto-ticker',
  ticker: data.value?.ticker,
  proprioJaLinkado: true,
}))

if (data.value) {
  const v = data.value
  // Sino e convite devem refletir a mesma confirmação e consumir um único retorno do login.
  provide('alertaPaginaTeto', useAlertaPrecoTeto(ticker, v.consenso > 0 ? v.consenso : null))
  usePageSeo({
    title: v.title,
    description: v.description,
    path: `/calculadora/preco-teto/${v.ticker}`,
    dateModified: modificacaoPrecoTeto(v.dataISO),
    robots: robotsDePrecoTeto(v.ticker),
    breadcrumbs: trilha,
  })
}

const brl = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)

const dados = computed(() => ({
  price: view.value.preco, lpa: Math.max(0, view.value.lpa), vpa: view.value.vpa,
  dividend: view.value.dividendo, sectorPL: view.value.sectorPL,
}))
function ajustar() {
  return navigateTo(linkSimulacao('/calculadora/preco-teto', { ticker, ...dados.value, ajustar: 1 }))
}
const escolhido = ref(6)
const linhaAtual = computed(() => view.value.tabela.find(l => l.pct === escolhido.value))
const dividendo = computed(() => view.value.dividendo.toLocaleString('pt-BR', {
  style: 'currency', currency: 'BRL', maximumFractionDigits: 5,
}))
</script>

<template>
  <div v-if="data" class="ptt">
    <CalcTetoPainel ativo :ticker="view.ticker" :nome="view.nome" :dados="dados" :data="view.dataISO"
      origem="mercado" :estimado="view.dividendoFonte === 'dy'" :link="route.path"
      @ajustar="ajustar" @trocar="t => navigateTo('/calculadora/preco-teto/' + t)" />

    <div class="ptt__limite">
      <CalcConvitePrecoTeto :ticker="view.ticker" :alvo="view.consenso > 0 ? view.consenso : null" />

      <section v-if="linhaAtual" class="ptt__renda" aria-labelledby="renda-titulo">
        <div>
          <h2 id="renda-titulo">Qual teto corresponde à renda desejada?</h2>
          <p>A conta usa {{ dividendo }} por {{ view.unidade }} em proventos de {{ view.ticker }} nos últimos 12 meses{{ view.dividendoFonte === 'dy' ? ' (estimativa pelo dividend yield)' : '' }}. Quanto maior a renda percentual desejada, menor o teto.</p>
        </div>
        <div class="ptt__escolha" aria-live="polite" aria-atomic="true">
          <span>Para uma renda anual de {{ escolhido }}%</span>
          <strong>{{ brl(linhaAtual.teto) }}</strong>
          <span>{{ dividendo }} ÷ {{ (escolhido / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) }} por {{ view.unidade }}</span>
        </div>
        <p class="ptt__nota">Bazin usa 6% ao ano. Esta comparação não muda a média dos métodos.</p>
        <div role="group" :aria-label="'Preço teto de ' + ticker + ' por dividend yield desejado'" class="ptt__regua">
          <button v-for="linha in view.tabela" :key="linha.pct" type="button" :aria-pressed="escolhido === linha.pct"
            @click="escolhido = linha.pct">
            <span>{{ linha.pct }}%</span>
            <span class="ptt__barra"><i :style="{ width: 400 / linha.pct + '%' }" /></span>
            <span><small v-if="linha.bazin">Bazin</small>{{ brl(linha.teto) }}</span>
          </button>
        </div>
      </section>

      <div class="ptt__canal"><NuWhatsApp faixa :aporte="aporteCarteira(view.ticker)" /></div>

      <section class="ptt__passos">
        <div>
          <h2>Como calculamos o preço teto de {{ view.ticker }}</h2>
          <p>{{ view.resposta }}</p>
        </div>
        <ol>
          <li v-for="passo in view.passos" :key="passo.titulo">
            <h3>{{ passo.titulo }}</h3>
            <p v-for="(linha, i) in passo.linhas" :key="i">{{ linha }}</p>
          </li>
        </ol>
      </section>

      <section class="ptt__texto">
        <h2 class="ptt__h2">{{ view.nome }} ({{ view.ticker }})</h2>
        <p class="ptt__p">{{ view.paragrafo }}</p>
        <nav class="ptt__links" aria-label="Páginas deste papel">
          <NuxtLink :to="view.assetHref">Página de {{ view.ticker }}</NuxtLink>
          <NuxtLink v-if="view.dividendosHref" :to="view.dividendosHref">Dividendos de {{ view.ticker }}</NuxtLink>
          <NuxtLink v-if="tickerNaListaImpostoRenda(view.ticker)" :to="`/imposto-de-renda/${view.ticker}`">Como declarar {{ view.ticker }} no IR</NuxtLink>
          <NuxtLink v-if="view.setorHref" :to="view.setorHref">Setor {{ view.setorNome }}</NuxtLink>
          <NuxtLink to="/calculadora/preco-teto/bazin">Método de Bazin</NuxtLink>
          <NuxtLink to="/calculadora/preco-teto/graham">Fórmula de Graham</NuxtLink>
        </nav>
        <nav v-if="view.relacionados.length" class="ptt__rel" aria-label="Preço teto de outros papéis do mesmo setor">
          <h2 class="ptt__h2">Preço teto no mesmo setor</h2>
          <div class="ptt__links">
            <NuxtLink v-for="r in view.relacionados" :key="r.ticker" :to="r.href">Preço teto {{ r.ticker }}</NuxtLink>
          </div>
        </nav>
      </section>
    </div>
    <CalcDuvidas class="ptt__faq" :total="view.faq.length">
      <NuFaqAccordion :items="view.faq" :default-open="-1" />
    </CalcDuvidas>
    <NuVejaTambem :links="veja" />
    <AssinaturaCenarios de="teto-ativo-cenarios" fecho />
  </div>
  <CalcTetoPainel v-else-if="!renamedTo" ativo :ticker="ticker" :link="route.path" origem="indisponivel"
    :sem-cobertura="semCobertura" :dados="{ price: 0, lpa: 0, vpa: 0, dividend: 0, sectorPL: 0 }"
    @repetir="repetir" @ajustar="navigateTo({ path: '/calculadora/preco-teto', query: { ticker, ajustar: 1 } })"
    @trocar="t => navigateTo('/calculadora/preco-teto/' + t)" />
</template>

<style scoped>
.ptt__limite { margin-inline: var(--nu-coluna); }
.ptt__limite h2 { font: 300 clamp(31px,3.4vw,48px)/1.06 var(--nu-hn-serifa); letter-spacing: -.035em; margin: 0; text-wrap: balance; }
.ptt__limite p { font-size: clamp(16px,1.28vw,18px); color: var(--nu-hn-cinza-2); line-height: 1.5; margin: 16px 0 0; }
.ptt__limite :deep(.ptc) { max-width: none; padding: 24px 0; margin: 0; background: none; border-radius: 0; border-bottom: 1px solid var(--nu-hn-fio); gap: 6px 30px; }
.ptt__limite :deep(.ptc__titulo) { font: 300 28px/1.1 var(--nu-hn-serifa); }
.ptt__limite :deep(.ptc__btn) { border-radius: 10px; }
@media (min-width: 801px) {
  .ptt__limite :deep(.ptc) { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
  .ptt__limite :deep(.ptc > *) { grid-column: 1; }
  .ptt__limite :deep(.ptc .ptc__btn--acao) { grid-column: 2; grid-row: 1/4; align-self: center; }
}
.ptt__renda, .ptt__passos {
  display: grid; grid-template-columns: minmax(0, .86fr) minmax(0, 1fr); gap: 8%; align-items: center;
  margin-block: clamp(32px,4vw,72px);
}
.ptt__renda { grid-template-rows: auto auto auto; row-gap: 0; }
.ptt__renda > div:first-child { align-self: end; }
.ptt__renda .ptt__nota { align-self: start; }
.ptt__regua { grid-area: 1/2/4/3; }
.ptt__escolha { display: grid; gap: 6px; margin-top: 24px; color: var(--nu-hn-cinza-2); font-variant-numeric: tabular-nums; }
.ptt__escolha strong { font: 300 clamp(42px,5vw,70px)/1 var(--nu-hn-serifa); color: var(--nu-blue-text); letter-spacing: -.035em; }
.ptt__renda .ptt__nota { font-size: 14px; }
.ptt__regua { display: grid; grid-template-columns: auto 1fr auto; }
.ptt__regua button {
  display: grid; grid-column: 1/-1; grid-template-columns: subgrid; gap: 12px; align-items: center; min-height: 45px;
  background: none; border: 0; border-radius: 8px; text-align: left; cursor: pointer; padding: 0 12px;
  font: 500 16px var(--nu-font); color: var(--nu-hn-tinta); font-variant-numeric: tabular-nums;
}
.ptt__regua button:hover { background: var(--nu-white); }
.ptt__regua button[aria-pressed=true] { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.ptt__regua button span:last-child { text-align: right; }
.ptt__regua small { font-size: 13px; margin-right: 10px; }
.ptt__barra i { display: block; height: 7px; border-radius: 2px; background: #aabcec; }
.ptt__regua button[aria-pressed=true] i { background: var(--nu-blue); }
.ptt__passos { align-items: start; }
@media (min-width: 801px) { .ptt__passos > div { position: sticky; top: 100px; } }
.ptt__passos ol { padding: 0; margin: 0; list-style: none; }
.ptt__passos li + li { margin-top: 24px; }
.ptt__passos h3 { font-size: 19px; margin: 0; font-weight: 550; }
.ptt__passos li p { margin-top: 5px; }
.ptt__texto { border-top: 1px solid var(--nu-hn-fio); padding-block: clamp(30px,4vw,60px); }
.ptt__texto p { max-width: 72ch; }
.ptt__links { display: flex; flex-wrap: wrap; gap: 0 24px; margin-top: 16px; }
.ptt__links a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 550; color: var(--nu-blue-text); }
.ptt__rel { margin-top: 34px; }
.ptt__rel h2 { font-size: 30px; }
@media (max-width: 800px) {
  .ptt__renda, .ptt__passos { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .ptt__limite :deep(.ptc__btn--acao) { margin-top: 10px; }
  .ptt__regua button { font-size: 15px; padding-inline: 8px; }
  .ptt__renda { grid-template-rows: auto; gap: 8px; }
  .ptt__regua { grid-area: auto; }
  .ptt__renda .ptt__nota { order: 1; margin: 4px 0 0; }
  .ptt__escolha {
    margin: 0; padding-block: 12px; position: sticky; top: 50px; z-index: 1;
    background: var(--nu-page); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    font-size: 14px; gap: 0 6px;
  }
  .ptt__escolha strong { font-size: clamp(28px, 8.3vw, 38px); }
  .ptt__escolha span:last-child { width: 100%; font-size: 13px; }
  .ptt__regua button { scroll-margin-top: 140px; }

}
</style>
