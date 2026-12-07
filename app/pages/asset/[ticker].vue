<script setup lang="ts">
import type { AtivoDirecaoVM } from '~/composables/useAtivoDirecao'
import AtivoNoite from '~/components/ativo/AtivoNoite.vue'
// /asset/[ticker] — página de ativo (PR2, nasceu como /acao/[ticker]).
// A URL canônica voltou a ser /asset/{ticker} (equity de SEO da Redentia
// antiga). /acao/{ticker} 301a para cá já em caixa alta
// (server/middleware/atalho-canonico.ts). SÓ a URL mudou: composables/componentes internos mantêm o
// nome do domínio (useAcao, types/acao, Acao*.vue) — renomear seria churn
// sem ganho. O layout default já renderiza NuHeader + NuMarketTicker +
// NuFooter; o miolo é o AtivoNoite (components/ativo/AtivoNoite.vue), na ordem
// da barra de seções: o ativo (preço, gráfico, resumo) → indicadores → por
// dentro (ETF) → proventos → análise → sobre → teses → notícias → cadeia →
// setor → perguntas.
//
// TIPOS DE ATIVO (2026-07-13): a mesma página serve ação, FII, BDR, ETF e
// CRIPTO — cada seção degrada por payload (vazio → some), então o template é
// um só e o useAcao decide o que existe por tipo. Cripto é fluxo próprio
// (GET /crypto/{symbol}): sem fundamentos B3/score/consenso/teses/dividendos.
//
// SEO: SSR-first (o fetch do perfil roda no servidor via useAsyncData —
// preço real no HTML da 1ª resposta), canonical MAIÚSCULO com 301 do
// lowercase, JSON-LD por tipo (Corporation pra ação/BDR, InvestmentFund pra
// FII/ETF, WebPage simples pra cripto — não inventar tipo financeiro) +
// BreadcrumbList + FAQPage (editorial). routeRules '/asset/**' cacheia 120s.
// Papel deslistado da B3 (372 em 18/09/2026) responde 410 no SSR e cai na
// app/error.vue — nunca 404 (o ativo existiu) e nunca 503 (não volta).
// Código TROCADO (rename/merger: EMBR3 → EMBJ3) responde 301 pro código novo
// com `?de=` (a faixa do hero confirma o par; canonical segue a URL limpa).
//
// "Seguir" (29/09/2026): a estrela do hero e o gancho do primeiro uso são
// client-only — o HTML cacheado na borda é o mesmo pra logado e anônimo.

// Formatos aceitos (as MESMAS regexes vivem no useAcao, que decide o fluxo
// A forma do símbolo vive em app/utils/tickerClass.ts (fonte única):
// 'b3' (PETR4, AAPL34) e 'flex' (AAPL, BTC, BRK-B) passam; 'flex' tem a
// CLASSE decidida por dado no useAcao (US em tickers > cripto no 404).
// Fora disso → 404 antes de qualquer fetch.

// Moldura nova (A1Ativo, 07/12/2026): o topo é o bloco azul (no celular o
// topo fino vai por cima dele) e a página põe a própria caixa de conversa,
// encaixada no pé do azul (AtivoNoite).
definePageMeta({
  azul: true,
  conversaPropria: true,
  middleware: [
    (to) => {
      const raw = String(to.params.ticker ?? '')
      const upper = raw.toUpperCase()
      if (symbolShape(upper) === 'invalid') {
        return abortNavigation(createError({ statusCode: 404, statusMessage: 'Ativo não encontrado' }))
      }
      // Canonical maiúsculo: /asset/petr4 → 301 /asset/PETR4 (e /asset/btc → /asset/BTC).
      // A query vai junto (utm_*, ?seguir=1 da volta do login): até 29/09/2026
      // /asset/embr3?utm_source=x caía em /asset/EMBR3 sem ela.
      if (raw !== upper) {
        return navigateTo({ path: `/asset/${upper}`, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
      }
    },
  ],
})

const route = useRoute()
const ticker = String(route.params.ticker ?? '').toUpperCase()
// o sujeito dos cartões que vão ao chat ("P/L PETR4"): useSobreDoContexto
proverSobreDoContexto(ticker)

const { data, error, activeRange, setRange, rangeLoading, currentSeries, position } = await useAcao(ticker)

// Código trocado → 301 pro /asset do código novo (preserva a query, soma
// `?de=` pra faixa do destino). Sem throw depois: o render segue vazio
// (v-if abaixo) e o servidor responde o redirect no lugar do HTML.
const renamedTo = renamedTargetOfError(error.value)
if (renamedTo) {
  await navigateTo(
    { path: `/asset/${renamedTo}`, query: { ...route.query, de: ticker } },
    { redirectCode: 301, replace: true },
  )
} else if (error.value || !data.value) {
  const err = error.value as { statusCode?: number, statusMessage?: string, data?: unknown } | null
  const status = err?.statusCode
  // 404 e 410 são VEREDITOS sobre o ativo e atravessam inteiros: 404 "nunca
  // existiu", 410 "existiu e saiu da B3" (papel deslistado — ver
  // app/utils/delisted.ts). Traduzir o 410 em 503, como era até 18/09/2026,
  // dizia ao Google "volte depois" sobre 372 páginas que não voltam.
  // Qualquer outro erro é transitório e vira 503: um 404/410 por backend fora
  // do ar envenenaria o índice de papel vivo.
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

const acao = computed(() => data.value!)
// Links de proventos (app/utils/proventosLinks.ts): /dividendos quando
// GET /api/dividends/tickers lista o ticker como pagador (ou há barras), e
// /quanto-rende com renda em 12 meses. Falha do endpoint → só as barras.
const { data: pagadorData } = await useFetch<{ pagador: boolean }>(`/api/dividendos-pagador/${ticker}`, {
  key: `dividendos-pagador:${ticker}`,
  default: () => ({ pagador: false }),
})
const proventosHrefs = computed(() => hrefsDeProventos({
  ticker,
  kind: data.value?.kind ?? '',
  pagador: !!pagadorData.value?.pagador,
  barras: data.value?.dividends?.bars.length ?? 0,
  renda12: data.value?.dividends?.sum12 ?? 0,
}))
const quantoRendeHref = computed(() => proventosHrefs.value.quantoRende)
const vejaCtr = linksVejaTambem({ pagina: 'asset', ticker, proprioJaLinkado: true })
const relacionados = computed(() => relacionadosComProventos(
  [...(data.value?.relacionados ?? []), ...vejaCtr],
  proventosHrefs.value,
  ticker,
))
// "EMBR3 agora negocia como EMBJ3." — só com `?de=` confirmado pelo backend
const renamedFrom = data.value ? await useRenamedFrom(ticker) : computed(() => null)

// A página é "A noite" (AtivoNoite, escolhida pelo dono em 03/11/2026 entre
// três direções). Ela recebe o payload do useAcao inteiro (o `vm`) e só muda a
// forma: o SEO é o daqui (usePageSeo abaixo), com o mesmo H1, os mesmos
// títulos, o mesmo FAQPage e todo o texto e os links no HTML do servidor;
// scripts/seo-paridade-ativo.mjs confere contra a página anterior salva.
const vm = computed<AtivoDirecaoVM | null>(() => (data.value
  ? {
      acao: acao.value,
      position: position.value,
      renamedFrom: renamedFrom.value,
      // cripto não está em `tickers`: a watchlist não a aceita (ver SeguirAtivo)
      seguivel: acao.value.kind !== 'crypto',
      range: activeRange.value,
      setRange,
      rangeLoading: rangeLoading.value,
      series: currentSeries.value,
      dividendosHref: proventosHrefs.value.dividendos,
      quantoRendeHref: quantoRendeHref.value,
      relacionados: relacionados.value,
    }
  : null))

if (data.value) {
  const assetUrl = `${useSiteOrigin()}/asset/${ticker}`
  // JSON-LD por tipo: Corporation (ação/BDR), InvestmentFund (FII/ETF) e
  // WebPage pra cripto (schema.org não tem tipo honesto pra criptoativo).
  const kind = acao.value.kind
  const structuredData: Record<string, unknown>[] = [
    kind === 'crypto'
      ? { '@type': 'WebPage', name: `${acao.value.name} (${ticker})`, url: assetUrl }
      : kind === 'fii' || kind === 'etf'
        ? { '@type': 'InvestmentFund', name: acao.value.name, tickerSymbol: ticker, url: assetUrl }
        : { '@type': 'Corporation', name: acao.value.name, tickerSymbol: ticker, url: assetUrl },
  ]
  // FAQPage NÃO é emitido aqui desde 03/08/2026. Ele vinha de `seo.faq`, que sai
  // do mesmo `editorial.faq_extended` que agora alimenta o AcaoEditorial visível,
  // e o NuFaqAccordion já emite o FAQPage por conta própria. Manter os dois era
  // schema duplicado — e, antes disso, era FAQPage sem NENHUM conteúdo visível
  // correspondente na página, que é justamente o que o Google trata como sinal
  // vazio. Ver app/components/acao/AcaoEditorial.vue.

  usePageSeo({
    title: acao.value.resumo?.title || acao.value.seo.title,
    description: acao.value.resumo?.description || acao.value.seo.description,
    // path, nunca a query: ?de= e ?seguir= têm canonical pra URL limpa
    path: `/asset/${ticker}`,
    structuredData,
    // pregão do dado exibido (price_date da cotação), nunca o calendário
    dateModified: acao.value.dataDate,
    breadcrumbs: trilhaAtivo(ticker),
  })
}
</script>

<template>
  <AtivoNoite v-if="vm" :vm="vm" />
</template>
