<script setup lang="ts">
// /dividendos/[ticker] — landing SEO de proventos (long-tail "dividendos
// petr4", top orgânico da Redentia antiga). A estrutura vem da página antiga
// (Frontend/app/pages/dividendos/[ticker].vue): hero com DY + resposta
// direta, histórico, seções educacionais e FAQ. O visual é 100% linguagem Nu
// (topo em duas colunas com os números no cartão carvão, bandas Calc,
// NuDividendBars, NuFaqAccordion, NuCtaBanner) e o
// conteúdo é 100% dinâmico dos dados reais (a antiga era um map estático de
// 12 tickers; esta cobre qualquer ticker com proventos na base).
//
// Dados: useDividendos (SSR-first, /tickers + /fundamentals/overview +
// /dividends). Existência: regex → 404 antes de fetch; lowercase → 301
// MAIÚSCULO (mesmo padrão do /asset); ticker sem NENHUM provento e sem DY →
// 404 (thin content é pior que nada); papel deslistado da B3 → 410, igual
// ao /asset.
//
// SEO: canonical /dividendos/{TICKER}, title com o ano corrente, FAQPage
// JSON-LD emitido pelo NuFaqAccordion (fonte única) + BreadcrumbList
// Início → /asset/{T} → Dividendos via usePageSeo. Cache: routeRules
// '/dividendos/**' já configurado no nuxt.config (s-maxage=3600).
//
// Código TROCADO (EMBR3 → EMBJ3) responde 301 pro /dividendos do código novo
// com `?de=`, mesma regra do /asset. A estrela "Seguir" do hero é client-only
// (o HTML cacheado é o mesmo pra logado e anônimo).
//
// Robustez (11/11/2026, docs/aportou/robustez.md): o topo entra em cascata nos
// tokens e a sombra do cartão carvão não é mais cortada pela banda de baixo; o
// "Próximo pagamento" deixou de ser quatro caixas (é um cartão só, com as datas
// e o valor separados por fios); o "Perguntar à IA" do FAQ é a pílula carvão,
// como no /asset; os cartões de "Continue a análise" sobem e afundam nos
// tokens, com o foco de 3px; o que está abaixo da dobra entra com o v-revelar.

const TICKER_RE = /^[A-Z][A-Z0-9]{3}\d{1,2}$/

definePageMeta({
  middleware: [
    (to) => {
      const raw = String(to.params.ticker ?? '')
      const upper = raw.toUpperCase()
      if (!TICKER_RE.test(upper)) {
        return abortNavigation(createError({ statusCode: 404, statusMessage: 'Ativo não encontrado' }))
      }
      // Canonical maiúsculo: /dividendos/petr4 → 301 /dividendos/PETR4, com a
      // query junto (mesma regra do /asset).
      if (raw !== upper) {
        return navigateTo({ path: `/dividendos/${upper}`, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
      }
    },
  ],
})

const route = useRoute()
const ticker = String(route.params.ticker ?? '').toUpperCase()
// o sujeito dos cartões que vão ao chat ("P/L PETR4"): useSobreDoContexto
proverSobreDoContexto(ticker)

const { data, error } = await useDividendos(ticker)

// Código trocado → 301 (query preservada + `?de=`); o render segue vazio.
// Destino: o /dividendos do código novo, ou o /asset dele quando o código
// novo não tem provento (useDividendos → rotaDoCodigoNovo).
const renamedTo = renamedTargetOfError(error.value)
if (renamedTo) {
  const pagina = renamedRotaOfError(error.value) === 'asset' ? 'asset' : 'dividendos'
  await navigateTo(
    { path: `/${pagina}/${renamedTo}`, query: { ...route.query, de: ticker } },
    { redirectCode: 301, replace: true },
  )
} else if (error.value || !data.value) {
  const err = error.value as { statusCode?: number, statusMessage?: string, data?: unknown } | null
  const status = err?.statusCode
  // 404 e 410 atravessam inteiros, como no /asset: 410 é "existiu e saiu da
  // B3" (app/utils/delisted.ts). Até 23/09/2026 esta linha traduzia o 410 em
  // 503 e mandava o Google voltar depois. Qualquer outro erro é transitório
  // e segue 503: um 404/410 por backend fora envenenaria o índice.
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
    statusMessage: status === 404 ? `Sem histórico de proventos para ${ticker}` : 'Dados temporariamente indisponíveis',
    fatal: true,
  })
}

const div = computed(() => data.value!)
// "EMBR3 agora negocia como EMBJ3." — só com `?de=` confirmado pelo backend
const renamedFrom = data.value ? await useRenamedFrom(ticker) : computed(() => null)

// Alternância de bandas: o histórico vem depois do resumo (branco) quando ele
// existe; sem resumo, o histórico encosta no hero (creme) e inverte o ciclo.
// Próximos pagamentos entra sempre. Outras empresas do setor só com segmento.
const histTone = computed<'cream' | 'white'>(() => (div.value?.resumo ? 'cream' : 'white'))
const flip = (t: 'cream' | 'white'): 'cream' | 'white' => (t === 'cream' ? 'white' : 'cream')
const proximosTone = computed<'cream' | 'white'>(() => flip(histTone.value))
const mostraPares = computed(() => !!div.value?.pares.segmento)
const paresTone = computed<'cream' | 'white'>(() => flip(proximosTone.value))
const blocosTone = computed<'cream' | 'white'>(() => flip(mostraPares.value ? paresTone.value : proximosTone.value))
const tomAntesDaEdu = computed<'cream' | 'white'>(() => {
  if ((div.value?.blocos.length ?? 0) > 0) return blocosTone.value
  if (mostraPares.value) return paresTone.value
  return proximosTone.value
})
const eduTones = computed(() => {
  const tones: ('cream' | 'white')[] = []
  let t = tomAntesDaEdu.value
  for (let i = 0; i < (div.value?.edu.length ?? 0); i++) {
    t = flip(t)
    tones.push(t)
  }
  return tones
})
const faqTone = computed(() => flip(eduTones.value[eduTones.value.length - 1] ?? tomAntesDaEdu.value))
const crossTone = computed(() => flip(faqTone.value))
// A rota /setores/{slug} chega com o PR das páginas de segmento. Sem o arquivo, o link não sai.
const temRotaSetores = Object.keys(import.meta.glob('../setores/*.vue')).some((caminho) => caminho.includes('[slug]'))
const hrefSegmento = computed(() => (div.value ? hrefSetorSeRota(div.value.pares, temRotaSetores) : null))

const trilha = [
  { name: 'Início', path: '/' },
  { name: ticker, path: `/asset/${ticker}` },
  { name: 'Dividendos', path: `/dividendos/${ticker}` },
]
const veja = linksVejaTambem({ pagina: 'dividendos', ticker, proprioJaLinkado: true })

if (data.value) {
  usePageSeo({
    title: div.value.seo.title,
    description: div.value.seo.description,
    // path, nunca a query: ?de= e ?seguir= têm canonical pra URL limpa
    path: `/dividendos/${ticker}`,
    // pregão da cotação usada no DY (price_date do perfil), nunca o calendário
    dateModified: div.value.dataDate,
    // sem provento no histórico: fora do índice, links continuam seguíveis
    robots: robotsDeDividendos(div.value.temHistorico),
    breadcrumbs: trilha,
  })
}

// "Perguntar à IA" abre o painel do chat aqui mesmo (11/11/2026): a pergunta
// mora no painel desde 02/11, e a /busca não é mais onde se conversa.
const painel = useChatPainel()

// a data do último pregão lido, visível (#253): é a mesma do dateModified do JSON-LD
const atualizadoEm = computed(() => div.value?.dataDate ? div.value.dataDate.split('-').reverse().join('/') : null)
</script>

<template>
  <div v-if="data">
    <!-- ============ Topo em duas colunas: o papel e a resposta direta à esquerda;
         DY 12M, proventos, cotação e próximo pagamento no cartão carvão à direita ============ -->
    <section class="dvt__topo" :class="{ 'dvt__topo--so': !div.hero.stats.length }">
      <div class="dvt__topo-grade">
        <div class="dvt__topo-texto">
          <NuTrilha :crumbs="trilha" class="dvt__trilha" />
          <NuEyebrow como="p">{{ div.hero.companyLine }}</NuEyebrow>
          <h1 class="dvt__h1">Dividendos de {{ ticker }}.</h1>
          <p class="dvt__lead">{{ div.hero.sub }}</p>
          <p v-if="div.dataDate" class="dvt__atualizado">Atualizado em <time :datetime="div.dataDate">{{ atualizadoEm }}</time>, com o último pregão lido.</p>
          <p v-if="renamedFrom" class="dvt__renamed">{{ renamedFrom }} agora negocia como {{ ticker }}.</p>
          <!-- Seguir: estrela + retorno curto (client-only; SSR sempre "Seguir") -->
          <div class="dvt__follow">
            <SeguirAtivo :ticker="ticker" :path="`/dividendos/${ticker}`" />
          </div>
        </div>
        <DividendosStats v-if="div.hero.stats.length" :items="div.hero.stats" />
      </div>
      <!-- Depois do cartão de números do topo e antes do resumo, do FAQ,
           de "Continue a análise" e de "Veja também". O "Seguir" fica no hero. -->
      <CtaConectarCarteira
        class="dvt__conectar"
        titulo="Veja esses proventos na sua carteira"
        corpo="Conecte pelo Open Finance, só leitura: a Aportou mostra o que você recebeu, com os seus números, e a decisão continua sendo sua."
        to="/assinar?quiz=1&de=dividendos"
      />
    </section>

    <!-- ============ Resumo 12M: stats + barras anuais (NuDividendBars) ============ -->
    <DividendosResumo
      v-if="div.resumo"
      :ticker="ticker"
      :is-fii="div.isFii"
      :heading="div.resumo.heading"
      :subtitle="div.resumo.subtitle"
      :rows="div.resumo.rows"
      :bars="div.resumo.bars"
      :bars-note="div.resumo.barsNote"
      :fonte="div.resumo.fonte"
    />

    <!-- ============ Histórico real: tabela pagamento a pagamento ============ -->
    <CalcBand :tone="histTone" title="Pagamento por pagamento.">
      <template #dek>
        <p>Cada {{ div.isFii ? 'rendimento' : 'provento' }} de {{ ticker }} registrado na B3, com data com, data de pagamento, tipo e valor por {{ div.isFii ? 'cota' : 'ação' }}. A data ex é o pregão seguinte à data com.</p>
      </template>
      <div v-if="div.proximo" v-revelar class="dvt__next">
        <h3 class="dvt__next-title">Próximo pagamento</h3>
        <div class="dvt__next-grid" :class="{ 'dvt__next-grid--white': histTone === 'cream' }">
          <div class="dvt__next-card">
            <span class="dvt__next-label">Data com</span>
            <span class="dvt__next-value">{{ div.proximo.com }}</span>
          </div>
          <div class="dvt__next-card">
            <span class="dvt__next-label">Data ex</span>
            <span class="dvt__next-value">{{ div.proximo.ex }}</span>
          </div>
          <div class="dvt__next-card">
            <span class="dvt__next-label">Data de pagamento</span>
            <span class="dvt__next-value">{{ div.proximo.pagamento }}</span>
          </div>
          <div
            v-for="(linha, i) in div.proximo.linhas"
            :key="`${linha.tipo}-${i}`"
            class="dvt__next-card"
          >
            <span class="dvt__next-label">{{ linha.tipo }}</span>
            <span class="dvt__next-value">{{ linha.valor }}</span>
          </div>
        </div>
        <p class="dvt__fonte">{{ div.proximo.fonte }}</p>
      </div>
      <div v-revelar class="dvt__band-body">
        <CalcTableCard
          v-if="div.history"
          :columns="div.history.columns"
          :rows="div.history.rows"
          :accent-col="3"
          :note="div.history.note"
          :tone="histTone === 'cream' ? 'white' : 'cream'"
          cards-mobile
        />
        <div v-else class="dvt__notice" :class="{ 'dvt__notice--cream': histTone === 'white' }">
          {{ div.historyNotice }}
        </div>
      </div>
      <p v-if="!div.blocos.length" class="dvt__cvm">{{ div.notaCvm }}</p>
    </CalcBand>

    <!-- Avisos com data com ou pagamento futuro. Sem linha futura, a frase
         neutra traz a data da consulta. A agenda fica ao lado da fonte. -->
    <CalcBand :tone="proximosTone" title="Próximos pagamentos.">
      <template #dek>
        <p v-if="div.proximos.vazio">{{ div.proximos.vazio }}</p>
        <p v-else-if="div.proximos.indisponivel">Os avisos de proventos da B3 não puderam ser lidos nesta página.</p>
        <p v-else>Avisos já registrados, com data com ou pagamento posterior à consulta.</p>
      </template>
      <div v-if="div.proximos.itens.length" class="dvt__avisos">
        <ul class="dvt__aviso-cards">
          <li v-for="(item, i) in div.proximos.itens" :key="`avc-${i}`" class="dvt__aviso-card" :class="{ 'dvt__aviso-card--white': proximosTone === 'cream' }">
            <div class="dvt__aviso-top">
              <span class="dvt__aviso-tipo">{{ item.tipo }}</span>
              <span class="dvt__aviso-valor">{{ item.valor }}</span>
            </div>
            <dl class="dvt__aviso-dl">
              <div><dt>Data com</dt><dd>{{ item.dataCom }}</dd></div>
              <div><dt>Pagamento</dt><dd>{{ item.pagamento }}</dd></div>
            </dl>
          </li>
        </ul>
        <div class="dvt__aviso-tabela" :class="{ 'dvt__aviso-tabela--white': proximosTone === 'cream' }">
          <table>
            <thead>
              <tr>
                <th scope="col">Tipo</th>
                <th scope="col">Valor</th>
                <th scope="col">Data com</th>
                <th scope="col">Pagamento</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in div.proximos.itens" :key="`avt-${i}`">
                <td>{{ item.tipo }}</td>
                <td class="dvt__num">{{ item.valor }}</td>
                <td class="dvt__num">{{ item.dataCom }}</td>
                <td class="dvt__num">{{ item.pagamento }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p class="dvt__fonte dvt__miolo">{{ div.proximos.fonte }}</p>
      <p class="dvt__agenda dvt__miolo">
        <NuxtLink to="/dividendos/agenda">Agenda de dividendos</NuxtLink>
      </p>
    </CalcBand>

    <CalcBand v-if="mostraPares" :tone="paresTone" title="Outras empresas do setor.">
      <template #dek>
        <p>{{ div.pares.nota }}</p>
      </template>
      <ul v-if="div.pares.itens.length" class="dvt__pares">
        <li v-for="par in div.pares.itens" :key="par.ticker">
          <NuxtLink :to="par.href" class="dvt__par" :class="{ 'dvt__par--white': paresTone === 'cream' }">{{ par.ticker }}</NuxtLink>
        </li>
      </ul>
      <p v-if="hrefSegmento" class="dvt__agenda dvt__miolo">
        <NuxtLink :to="hrefSegmento">Lista do segmento</NuxtLink>
      </p>
    </CalcBand>

    <!-- H2s da demanda: data com, pagamento, valor, último, JCP 2026, 2027 e DY.
         Cada bloco sai do mesmo histórico. Sem campo, o bloco não inventa número. -->
    <section
      v-if="div.blocos.length"
      class="dvt__blocos"
      :class="blocosTone === 'cream' ? 'dvt__blocos--cream' : 'dvt__blocos--page'"
    >
      <article v-for="b in div.blocos" :key="b.id" v-revelar class="dvt__bloco">
        <h2 :id="`bloco-${b.id}`" class="dvt__bloco-h2">{{ b.h2 }}</h2>
        <div
          v-if="b.linhas.length"
          class="dvt__next-grid"
          :class="{ 'dvt__next-grid--white': blocosTone === 'cream' }"
        >
          <div v-for="(linha, i) in b.linhas" :key="`${b.id}-${i}`" class="dvt__next-card">
            <span class="dvt__next-label">{{ linha.rotulo }}</span>
            <span class="dvt__next-value">{{ linha.valor }}</span>
          </div>
        </div>
        <div class="dvt__prose">
          <p v-for="(p, i) in b.paragrafos" :key="`${b.id}-p-${i}`">{{ p }}</p>
        </div>
        <p class="dvt__fonte">{{ b.fonte }}</p>
      </article>
      <p class="dvt__cvm">{{ div.notaCvm }}</p>
    </section>

    <!-- ============ Seções educacionais (adaptadas por tipo, dados reais) ============ -->
    <CalcSplit v-for="(s, i) in div.edu" :key="s.title" :tone="eduTones[i]">
      <template #title>{{ s.title }}</template>
      <div v-revelar class="dvt__prose">
        <p v-for="p in s.paragraphs" :key="p">{{ p }}</p>
      </div>
    </CalcSplit>

    <!-- ============ FAQ (FAQPage JSON-LD emitido pelo accordion) ============ -->
    <CalcSplit :tone="faqTone" wide>
      <template #title>Dúvidas sobre os {{ div.isFii ? 'rendimentos' : 'dividendos' }} de {{ ticker }}.</template>
      <template #left>
        <NuBotaoSeta variante="carvao" tamanho="m" class="dvt__pill" @click="painel.abrir()">Perguntar à IA</NuBotaoSeta>
      </template>
      <NuFaqAccordion :items="div.faq" :surface="faqTone === 'cream' ? 'white' : undefined" />
    </CalcSplit>

    <!-- ============ Cross-links: simulador + calculadora (deep-links), ranking, /asset ============ -->
    <CalcBand :tone="crossTone" title="Continue a análise.">
      <div v-revelar="{ alvo: 'filhos' }" class="dvt__grid-cards">
        <!-- Âncora "Simulador de dividendos" pra DONA do cluster, a
             /calculadora/acoes (bloco DONO DO CLUSTER em
             pages/calculadora/acoes.vue). Vem primeiro de propósito. O card de
             DY ao lado segue com a âncora de DY, que é o termo da página dele. -->
        <NuxtLink v-if="tickerNaListaImpostoRenda(ticker)" :to="`/imposto-de-renda/${ticker}`" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Como declarar {{ ticker }} no IR</h3>
          <p class="dvt__card-p">Ficha, rendimentos e ganho de capital. Conteúdo educativo, não é consultoria tributária.</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <NuxtLink v-if="div.quantoRendeHref" :to="div.quantoRendeHref" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Quanto rende um valor em {{ ticker }}</h3>
          <p class="dvt__card-p">Os proventos dos últimos 12 meses aplicados a um valor, no preço de hoje</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <NuxtLink v-if="div.simuladorHref" :to="div.simuladorHref" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Simulador de dividendos</h3>
          <p class="dvt__card-p">Quanto {{ ticker }} teria rendido com os {{ div.isFii ? 'rendimentos' : 'proventos' }} reinvestidos, no histórico real da B3</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <NuxtLink :to="`/calculadora/dividend-yield?ticker=${ticker}`" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Calculadora de dividend yield</h3>
          <p class="dvt__card-p">Simule o DY de {{ ticker }} com preço e proventos reais, já preenchidos</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <!-- SEO (14/12/2026): o preço teto do MESMO papel. Só sai para página que existe e está indexável (hrefPrecoTetoDeDividendos). -->
        <NuxtLink v-if="div.precoTetoHref" :to="div.precoTetoHref" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Preço teto de {{ ticker }}</h3>
          <p class="dvt__card-p">A conta de Bazin para {{ ticker }}, com a cotação de hoje e os {{ div.isFii ? 'rendimentos' : 'proventos' }} de 12 meses</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <NuxtLink to="/ranking/maiores-dividend-yield" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Maiores dividend yields da B3</h3>
          <p class="dvt__card-p">Ranking diário das ações e FIIs que mais pagam proventos</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <NuxtLink to="/dividendos/agenda" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Agenda de dividendos</h3>
          <p class="dvt__card-p">Pagamentos do mês na B3, com data com e data de pagamento</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <!-- SEO (10/12/2026, #256): as páginas de dividendos são as mais citadas pelas IAs; daqui a força vai para as calculadoras com busca (juros compostos e CDI). -->
        <NuxtLink to="/calculadora/juros-compostos" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Calculadora de juros compostos</h3>
          <p class="dvt__card-p">Quanto um valor vira com os {{ div.isFii ? 'rendimentos' : 'dividendos' }} reinvestidos e aporte todo mês</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
        <NuxtLink to="/calculadora/cdi" class="dvt__card-link" :class="{ 'dvt__card-link--white': crossTone === 'cream' }">
          <h3 class="dvt__card-link-title">Calculadora de CDI</h3>
          <p class="dvt__card-p">Quanto o mesmo dinheiro renderia no CDI, já com o imposto de renda</p>
          <span class="dvt__card-link-ir">Abrir<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg></span>
        </NuxtLink>
      </div>
      <div v-revelar class="dvt__cta">
        <NuCtaBanner
          :title="`A análise completa de ${ticker}`"
          subtitle="Cotação, gráfico de 12 meses, fundamentos, score e a leitura da IA da Aportou"
          :to="`/asset/${ticker}`"
        />
      </div>
    </CalcBand>
    <NuVejaTambem :links="veja" />
  </div>
</template>

<style scoped>
/* ——— o topo em duas colunas (2ª rodada da Aportou): como o topo do /asset ——— */
/* o topo fica por cima da banda de baixo: a sombra do cartão carvão desce sem ser cortada */
.dvt__topo {
  position: relative; z-index: 1;
  background: var(--nu-page); color: var(--nu-ink);
  padding: clamp(40px, 4.6vw, 72px) var(--nu-coluna) clamp(40px, 4.6vw, 64px);
}
.dvt__topo-grade { display: grid; grid-template-columns: minmax(0, 1fr); row-gap: clamp(32px, 3.4vw, 40px); }
/* o creme do card vira a faixa, senão some no creme da página */
.dvt__conectar { --nu-cream: var(--nu-band); min-width: 0; max-width: 100%; }
.dvt__topo-texto { min-width: 0; animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) both; }
.dvt__trilha { margin: 0 0 8px; }
.dvt__h1 { margin: 16px 0 0; font-size: clamp(40px, 4.8vw, 68px); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: .98; text-wrap: balance; }
.dvt__lead { margin: 20px 0 0; max-width: 46ch; color: var(--nu-gray-3); font-size: clamp(18px, 1.5vw, 21px); font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.45; text-wrap: pretty; }
@media (min-width: 1080px) {
  .dvt__topo-grade { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: clamp(36px, 4.4vw, 72px); align-items: center; }
  .dvt__topo--so .dvt__topo-grade { grid-template-columns: minmax(0, 1fr); }
}

.dvt__band-body { margin-top: clamp(32px, 4vw, 48px); }

.dvt__next { max-width: 1080px; margin: clamp(32px, 4vw, 40px) auto 0; }
.dvt__next-title {
  margin: 0 0 16px; color: var(--nu-ink); font-size: clamp(22px, 2.4vw, 28px);
  font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.1;
}
/* um cartão só, com as datas e o valor separados por fios (fio, não caixa) */
.dvt__next-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(176px, 100%), 1fr));
  border-radius: var(--nu-r-tile); overflow: hidden;
  background: var(--nu-card); box-shadow: var(--nu-shadow-quente);
}
.dvt__next-grid--white { background: var(--nu-white); box-shadow: var(--nu-shadow-branco); }
/* o fio do lado de cada célula e o de cima de cada fileira; os da borda somem no corte do cartão */
.dvt__next-card {
  display: flex; flex-direction: column; gap: 8px; min-width: 0;
  padding: 20px 24px; margin: -1px 0 0 -1px;
  border-top: 1px solid var(--nu-line-2); border-left: 1px solid var(--nu-line-2);
}
.dvt__next-label { color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); line-height: 1.35; overflow-wrap: anywhere; }
.dvt__next-value {
  color: var(--nu-ink); font-size: clamp(17px, 2vw, 22px); font-weight: var(--nu-w-forte);
  letter-spacing: var(--nu-ls-titulo); line-height: 1.25; overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.dvt__atualizado { margin: 12px 0 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.5; }
.dvt__fonte {
  margin: 16px 0 0; color: var(--nu-gray); font-size: 13px;
  font-weight: var(--nu-w-texto); line-height: 1.5; max-width: 72ch;
}
.dvt__miolo { max-width: 1080px; margin-left: auto; margin-right: auto; }

.dvt__avisos { max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0; min-width: 0; }
.dvt__aviso-cards { display: none; list-style: none; margin: 0; padding: 0; }
.dvt__aviso-card {
  min-width: 0; padding: 16px; border-radius: var(--nu-r-panel);
  background: var(--nu-card); box-shadow: var(--nu-shadow-quente);
}
.dvt__aviso-card--white { background: var(--nu-white); box-shadow: var(--nu-shadow-branco); }
.dvt__aviso-card + .dvt__aviso-card { margin-top: 10px; }
.dvt__aviso-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0; }
.dvt__aviso-tipo { min-width: 0; color: var(--nu-ink); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); overflow-wrap: anywhere; }
.dvt__aviso-valor { flex: 0 1 auto; color: var(--nu-ink); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; text-align: right; overflow-wrap: anywhere; }
.dvt__aviso-dl { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 16px; margin: 12px 0 0; }
.dvt__aviso-dl div { min-width: 0; }
.dvt__aviso-dl dt { margin: 0; color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio); }
.dvt__aviso-dl dd { margin: 2px 0 0; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.dvt__aviso-tabela {
  overflow: hidden; border-radius: var(--nu-r-card-lg);
  background: var(--nu-card); box-shadow: var(--nu-shadow-quente);
}
.dvt__aviso-tabela--white { background: var(--nu-white); box-shadow: var(--nu-shadow-branco); }
.dvt__aviso-tabela table { width: 100%; border-collapse: collapse; }
.dvt__aviso-tabela th {
  text-align: left; padding: 14px 16px; color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio);
  letter-spacing: 0.04em; text-transform: uppercase; border-bottom: 1px solid var(--nu-line);
}
.dvt__aviso-tabela td {
  padding: 14px 16px; border-bottom: 1px solid var(--nu-line-2); color: var(--nu-ink);
  font-size: 15px; vertical-align: middle; overflow-wrap: anywhere;
}
.dvt__aviso-tabela tr:last-child td { border-bottom: 0; }
.dvt__num { font-variant-numeric: tabular-nums; }
.dvt__agenda { margin-top: 18px; }
.dvt__agenda a {
  color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); text-decoration: none;
}
.dvt__agenda a:hover { text-decoration: underline; }
.dvt__agenda a:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; border-radius: 4px; }

.dvt__pares {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 12px; max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0; padding: 0; list-style: none;
}
.dvt__par {
  display: flex; align-items: center; justify-content: center; min-height: 56px; min-width: 0;
  padding: 12px 10px; border-radius: var(--nu-r-tile);
  background: var(--nu-card); box-shadow: var(--nu-shadow-quente);
  color: var(--nu-ink); font-weight: var(--nu-w-forte); letter-spacing: 0.02em;
  text-decoration: none; font-variant-numeric: tabular-nums; overflow-wrap: anywhere;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.dvt__par--white { background: var(--nu-white); box-shadow: var(--nu-shadow-branco); }
.dvt__par:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); color: var(--nu-blue-text); }
.dvt__par:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
@media (max-width: 800px) {
  .dvt__aviso-cards { display: flex; flex-direction: column; }
  .dvt__aviso-tabela { display: none; }
}
@media (max-width: 420px) {
  .dvt__aviso-dl { grid-template-columns: 1fr; }
  .dvt__aviso-top { flex-wrap: wrap; }
}

.dvt__blocos {
  padding: clamp(48px, 6vw, 88px) var(--nu-coluna);
}
.dvt__blocos--cream { background: var(--nu-band); }
.dvt__blocos--page { background: var(--nu-page); }
.dvt__bloco { max-width: 1080px; margin: 0 auto; min-width: 0; }
.dvt__bloco + .dvt__bloco { margin-top: clamp(40px, 5vw, 64px); }
.dvt__bloco-h2 {
  margin: 0 0 16px; color: var(--nu-ink);
  font-size: clamp(28px, 3.2vw, 40px); font-weight: var(--nu-w-display);
  letter-spacing: var(--nu-ls-display); line-height: 1.15; text-wrap: balance;
}
.dvt__bloco .dvt__next-grid { margin-top: 0; }
.dvt__bloco .dvt__prose { margin-top: 16px; }
.dvt__cvm {
  max-width: 1080px; margin: clamp(28px, 3vw, 40px) auto 0;
  color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5;
}
@media (max-width: 480px) {
  .dvt__next-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dvt__next-card { padding: 16px 20px; }
}

/* hero: faixa do código trocado + fileira do "Seguir" (a linha de retorno do
   SeguirAtivo quebra pra baixo do botão via flex-basis 100%) */
.dvt__renamed {
  display: flex; width: fit-content; max-width: 100%; margin: 20px 0 0; padding: 8px 12px;
  border-radius: var(--nu-r-tag); background: var(--nu-cream-2); color: var(--nu-gray-3);
  font-size: 13.5px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums;
}
.dvt__follow { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 32px; }

/* aviso honesto no lugar da tabela (histórico vazio ou indisponível) */
.dvt__notice {
  background: var(--nu-white);
  border-radius: var(--nu-r-card-lg);
  padding: clamp(26px, 4vw, 44px);
  box-shadow: var(--nu-shadow-quente);
  max-width: 1080px;
  margin: 0 auto;
  color: var(--nu-gray-3);
  font-size: var(--nu-fs-md);
  font-weight: var(--nu-w-texto);
  line-height: 1.65;
  text-align: center;
}
.dvt__notice--cream { background: var(--nu-card); }

/* prosa das bandas educacionais (mesma escala da calculadora de DY) */
.dvt__prose p {
  margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto);
  letter-spacing: var(--nu-ls-texto); line-height: 1.6;
}
.dvt__prose p:last-child { margin-bottom: 0; }

.dvt__pill { margin-top: 32px; }

/* cards-link de cross-link (anatomia da calculadora de DY) */
.dvt__grid-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: 16px; margin-top: clamp(32px, 4vw, 48px);
  /* 1080 cabe os 3 cards (3 × 320 + gaps) numa linha só */
  max-width: 1080px; margin-left: auto; margin-right: auto;
}
/* o cartão inteiro é o clique: sobe 2px e a sombra cresce no hover, afunda ao apertar, anel de 3px no foco */
.dvt__card-link {
  background: var(--nu-card); border-radius: var(--nu-r-panel); padding: 24px; box-shadow: var(--nu-shadow-quente);
  display: flex; flex-direction: column; gap: 8px;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.dvt__card-link--white { background: var(--nu-white); box-shadow: var(--nu-shadow-branco); }
.dvt__card-link:hover { transform: translateY(-2px); box-shadow: var(--nu-shadow-card); }
.dvt__card-link:active { transform: scale(.995); transition-duration: var(--nu-dur-rapida); }
.dvt__card-link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.dvt__card-link-title { margin: 0; color: var(--nu-ink); font-size: clamp(18px, 1.5vw, 21px); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.dvt__card-link:hover .dvt__card-link-title { color: var(--nu-blue-text); }
.dvt__card-p { margin: 0; color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.5; }
.dvt__card-link-ir { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 12px; color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.dvt__card-link-ir svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.dvt__card-link:hover .dvt__card-link-ir svg { transform: translateX(3px); }

.dvt__cta { max-width: 1080px; margin: clamp(24px, 3vw, 40px) auto 0; }

@media (max-width: 760px) {
  .dvt__card-link { padding: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .dvt__card-link, .dvt__card-link-ir svg, .dvt__card-link-title, .dvt__par { transition: none; }
  .dvt__card-link:hover, .dvt__card-link:active, .dvt__card-link:hover .dvt__card-link-ir svg, .dvt__par:hover { transform: none; }
  .dvt__topo-texto { animation: none; }
}
</style>
