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
  azul: true,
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
// o histórico pagamento a pagamento: 12 à mostra, o resto num toque (todas no HTML)
const HISTORICO_VISIVEL = 12
/** o histórico (Data com · Data de pagamento · Tipo · Valor): no celular é linha de lista,
 *  a data com à esquerda com o tipo embaixo, o valor à direita com o pagamento embaixo */
function colunasDoHistorico(cols: string[]) {
  const n = cols.length
  return cols.map((c, j) => {
    if (n === 4 && j === 1) return { rotulo: c, celular: 3, rotuloCel: 'pago em' }
    if (n === 4 && j === 2) return { rotulo: c, celular: 0 }
    return { rotulo: c, num: j === n - 1 }
  })
}
const historicoAberto = ref(false)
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
const { perfil } = useMoldura()
// a conversa mora no lançador do canto (ChatCanto): o papel vai junto pela rota (tickerDaRota)
// um valor de "número" que é frase (a data ex "Pregão seguinte à data com"): sai em 15px cinza, não no 22 do número
const ehTexto = (v: string) => !/\d/.test(v) && v.trim().split(/\s+/).length > 2
// as fontes de cada bloco num pé só, sem repetir (segunda passada, 08/12/2026)
const fontesDoPe = computed(() => {
  if (!div.value) return []
  const todas = [div.value.proximo?.fonte, div.value.proximos.fonte, ...div.value.blocos.map((b) => b.fonte), div.value.notaCvm]
  return [...new Set(todas.filter((f): f is string => !!f && !!f.trim()))]
})
useChatDaPagina(() => ({
  sugestoes: [`Quando ${ticker} paga o próximo provento?`, `Quanto ${ticker} pagou nos últimos 12 meses?`, 'O que é a data com?'],
}))
</script>

<template>
  <div v-if="data">
    <!-- ============ D1Dividendos (07/12/2026): o topo azul da moldura nova.
         A trilha e os botões na linha de cima; o H1 pequeno (o texto de
         sempre); o dividend yield como o número grande e os outros números
         numa fileira (DividendosStats, variante azul); ao lado, a resposta
         direta e a estrela "Seguir". A conversa mora no lançador do canto. ============ -->
    <NuAzul :rotulo="`Dividendos de ${ticker}`" :encaixe="false" topo-no-celular>
      <template #linha-topo>
        <NuMigalha sobre="azul" :crumbs="trilha" />
      </template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>

      <div class="dvt__cabeca">
        <h1 class="dvt__h1 nu-t4-in">Dividendos de {{ ticker }}.</h1>
        <p class="dvt__empresa nu-t4-in">{{ div.hero.companyLine }}</p>
      </div>
      <div class="dvt__azul-grade" :class="{ 'dvt__azul-grade--so': !div.hero.stats.length }">
        <!-- o texto vem antes no código (ordem de leitura: a resposta e o Seguir),
             e o CSS põe os números à esquerda, como o número do quadro -->
        <div class="dvt__lado nu-t4-in" style="animation-delay: .45s">
          <p class="dvt__lead">{{ div.hero.sub }}</p>
          <p v-if="renamedFrom" class="dvt__renamed">{{ renamedFrom }} agora negocia como {{ ticker }}.</p>
          <!-- Seguir: estrela + retorno curto (client-only; SSR sempre "Seguir") -->
          <div class="dvt__follow">
            <SeguirAtivo :ticker="ticker" :path="`/dividendos/${ticker}`" sobre="azul" />
          </div>
        </div>
        <DividendosStats v-if="div.hero.stats.length" :items="div.hero.stats" class="dvt__numeros" />
      </div>
    </NuAzul>
    <!-- Depois dos números do topo e antes do resumo, do FAQ,
         de "Continue a análise" e de "Veja também". O "Seguir" fica no topo. -->
    <section class="dvt__topo">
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
        <div class="dvt__next-grid" :style="{ '--dvt-n': Math.min(4, 3 + div.proximo.linhas.length) }">
          <div class="dvt__next-card">
            <span class="dvt__next-label">Data com</span>
            <span class="dvt__next-value">{{ div.proximo.com }}</span>
          </div>
          <div class="dvt__next-card">
            <span class="dvt__next-label">Data ex</span>
            <span class="dvt__next-value" :class="{ 'dvt__next-value--texto': ehTexto(div.proximo.ex) }">{{ div.proximo.ex }}</span>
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
      </div>
      <div v-revelar class="dvt__band-body">
        <NuTabelaCartao
          v-if="div.history"
          :id="`${ticker}-historico`"
          class="dvt__historico" :visiveis="HISTORICO_VISIVEL" :aberta="historicoAberto" :mais="false"
          :colunas="colunasDoHistorico(div.history.columns)"
          :numeros="false"
          :linhas="div.history.rows"
          :nota="div.history.note"
        />
        <!-- o histórico inteiro sai no HTML (todas as linhas); a tela mostra
             os 12 mais recentes e abre o resto num toque, como a tabela calma -->
        <button
          v-if="div.history && div.history.rows.length > HISTORICO_VISIVEL" type="button" class="nu-secao__mais dvt__ver-todos"
          :aria-expanded="historicoAberto" :aria-controls="`${ticker}-historico`" @click="historicoAberto = !historicoAberto"
        >
          {{ historicoAberto ? `Ver só os ${HISTORICO_VISIVEL} mais recentes` : `Ver os ${div.history.rows.length} pagamentos` }}
        </button>
        <div v-else class="dvt__notice" :class="{ 'dvt__notice--cream': histTone === 'white' }">
          {{ div.historyNotice }}
        </div>
      </div>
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
        <NuTabelaCartao
          :colunas="['Tipo', { rotulo: 'Valor', num: true }, { rotulo: 'Data com', celular: 0, rotuloCel: 'com' }, { rotulo: 'Pagamento', celular: 1, rotuloCel: 'paga em' }]"
          :linhas="div.proximos.itens.map((item) => [item.tipo, item.valor, item.dataCom, item.pagamento])"
          :numeros="false"
          rotulo-tabela="Próximos pagamentos"
        />
      </div>
      <p class="dvt__agenda dvt__miolo">
        <NuxtLink to="/dividendos/agenda" class="nu-secao__mais">Agenda de dividendos</NuxtLink>
      </p>
    </CalcBand>

    <CalcBand v-if="mostraPares" :tone="paresTone" title="Outras empresas do setor.">
      <template #dek>
        <p>{{ div.pares.nota }}</p>
      </template>
      <ul v-if="div.pares.itens.length" class="dvt__pares">
        <li v-for="par in div.pares.itens" :key="par.ticker">
          <NuLinhaLink :to="par.href" :rotulo="par.ticker">
            <template #icone><NuAssetLogo :ticker="par.ticker" :letter="par.ticker.charAt(0)" tile-bg="var(--nu-tile-blue-bg)" tile-fg="var(--nu-blue-deep)" :size="28" :radius="8" decorativo /></template>
          </NuLinhaLink>
        </li>
      </ul>
      <p v-if="hrefSegmento" class="dvt__agenda dvt__miolo">
        <NuxtLink :to="hrefSegmento" class="nu-secao__mais">Lista do segmento</NuxtLink>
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
        <!-- até 5 números: o cartão de números (colunas = total, sem casa vazia); mais que isso, a lista é uma tabela -->
        <div
          v-if="b.linhas.length && b.linhas.length <= 5"
          class="dvt__next-grid"
          :style="{ '--dvt-n': b.linhas.length }"
        >
          <div v-for="(linha, i) in b.linhas" :key="`${b.id}-${i}`" class="dvt__next-card">
            <span class="dvt__next-label">{{ linha.rotulo }}</span>
            <span class="dvt__next-value" :class="{ 'dvt__next-value--texto': ehTexto(linha.valor) }">{{ linha.valor }}</span>
          </div>
        </div>
        <NuTabelaCartao
          v-else-if="b.linhas.length"
          :colunas="['Provento', { rotulo: 'Valor', num: true }]"
          :numeros="false"
          :linhas="b.linhas.map((l) => [l.rotulo, l.valor])"
          :presa="false"
          :rotulo-tabela="b.h2"
          class="dvt__bloco-tabela"
        />
        <div class="dvt__prose">
          <p v-for="(p, i) in b.paragrafos" :key="`${b.id}-p-${i}`">{{ p }}</p>
        </div>
      </article>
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
      <NuFaqAccordion :items="div.faq" :surface="faqTone === 'cream' ? 'white' : undefined" />
    </CalcSplit>

    <!-- ============ Cross-links: simulador + calculadora (deep-links), ranking, /asset ============ -->
    <CalcBand :tone="crossTone" title="Continue a análise.">
      <ul class="nu-grade-cartoes dvt__grid-cards">
        <!-- Âncora "Simulador de dividendos" pra DONA do cluster, a
             /calculadora/acoes (bloco DONO DO CLUSTER em
             pages/calculadora/acoes.vue). Vem primeiro de propósito. O card de
             DY ao lado segue com a âncora de DY, que é o termo da página dele. -->
        <li v-if="tickerNaListaImpostoRenda(ticker)"><NuCartaoLink :to="`/imposto-de-renda/${ticker}`" :titulo="`Como declarar ${ticker} no IR`" texto="Ficha, rendimentos e ganho de capital. Conteúdo educativo, não é consultoria tributária." tag="h3" acao="Abrir" /></li>
        <li v-if="div.quantoRendeHref"><NuCartaoLink :to="div.quantoRendeHref" :titulo="`Quanto rende um valor em ${ticker}`" texto="Os proventos dos últimos 12 meses aplicados a um valor, no preço de hoje" tag="h3" acao="Abrir" /></li>
        <li v-if="div.simuladorHref"><NuCartaoLink :to="div.simuladorHref" titulo="Simulador de dividendos" :texto="`Quanto ${ticker} teria rendido com os ${div.isFii ? 'rendimentos' : 'proventos'} reinvestidos, no histórico real da B3`" tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink :to="`/calculadora/dividend-yield?ticker=${ticker}`" titulo="Calculadora de dividend yield" :texto="`Simule o DY de ${ticker} com preço e proventos reais, já preenchidos`" tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink to="/ranking/maiores-dividend-yield" titulo="Maiores dividend yields da B3" texto="Ranking diário das ações e FIIs que mais pagam proventos" tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink to="/dividendos/agenda" titulo="Agenda de dividendos" texto="Pagamentos do mês na B3, com data com e data de pagamento" tag="h3" acao="Abrir" /></li>
        <!-- SEO (10/12/2026): as páginas de dividendos são as mais citadas pelas IAs; daqui a força vai para as calculadoras com busca (juros compostos e CDI). -->
        <li><NuCartaoLink to="/calculadora/juros-compostos" titulo="Calculadora de juros compostos" :texto="`Quanto um valor vira com os ${div.isFii ? 'rendimentos' : 'dividendos'} reinvestidos e aporte todo mês`" tag="h3" acao="Abrir" /></li>
        <li><NuCartaoLink to="/calculadora/cdi" titulo="Calculadora de CDI" texto="Quanto o mesmo dinheiro renderia no CDI, já com o imposto de renda" tag="h3" acao="Abrir" /></li>
      </ul>
      <div v-revelar class="dvt__cta">
        <!-- quieta: o azul da tela é o convite de conectar, lá em cima -->
        <NuCtaBanner
          variante="quieta"
          :title="`A análise completa de ${ticker}`"
          subtitle="Cotação, gráfico de 12 meses, fundamentos, score e a leitura da IA da Aportou"
          :to="`/asset/${ticker}`"
        />
      </div>
    </CalcBand>
    <NuVejaTambem forma="lista" :links="veja" :colunas="2" :visiveis="8" />
    <!-- as fontes de cada bloco num pé só (o texto é o mesmo, sem repetir); a data do
         último pregão lido sai visível (é a mesma do dateModified do JSON-LD) -->
    <NuPeMeta :fontes="fontesDoPe" :atualizado="div.dataDate" fim regua />
  </div>
</template>

<style scoped>
/* ——— D1Dividendos (07/12/2026) na língua da base (segunda passada, 08/12/2026):
   a trilha é a NuMigalha sobre o azul; as tabelas são o NuTabelaCartao (número à
   direita, 1ª coluna presa no celular); os números de um bloco são um cartão só
   com colunas = total (sem casa vazia); os cartões-link são o NuCartaoLink; as
   fontes juntas no NuPeMeta do fim; sem botão de conversa (o lançador do canto). ——— */
.dvt__cabeca { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 14px; margin-top: 22px; }
.dvt__h1 { margin: 0; font-size: 18px; font-weight: var(--nu-w-texto); color: var(--nu-white); letter-spacing: -0.005em; line-height: 1.3; }
.dvt__empresa { margin: 0; font-size: 15px; color: var(--nu-azul-apoio); }
.dvt__azul-grade { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 360px); gap: 24px 48px; align-items: end; margin-top: 14px; }
.dvt__azul-grade--so { grid-template-columns: minmax(0, 640px); }
.dvt__numeros { order: 1; min-width: 0; }
.dvt__lado { order: 2; min-width: 0; padding-bottom: 10px; }
.dvt__lead { margin: 0; color: var(--nu-white); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.5; text-wrap: pretty; }
/* o convite de conectar logo abaixo do azul, na coluna */
.dvt__topo { position: relative; padding: clamp(28px, 3vw, 40px) var(--nu-coluna) 0; }
.dvt__conectar { min-width: 0; max-width: 100%; }
@media (max-width: 1023px) {
  .dvt__cabeca { margin-top: 10px; }
  .dvt__h1 { font-size: 15px; }
  .dvt__empresa { font-size: 13px; }
  .dvt__azul-grade, .dvt__azul-grade--so { grid-template-columns: minmax(0, 1fr); }
  .dvt__lado { padding-bottom: 0; }
  .dvt__lead { font-size: 15.5px; }
}

.dvt__band-body { margin-top: clamp(32px, 4vw, 48px); }
.dvt__ver-todos { margin-top: 8px; }

.dvt__next { max-width: 1080px; margin: clamp(32px, 4vw, 40px) auto 0; }
.dvt__next-title { margin: 0 0 16px; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
/* um cartão só, os números separados por fio vertical; as colunas são o total (--dvt-n) */
.dvt__next-grid {
  display: grid; grid-template-columns: repeat(var(--dvt-n, 4), minmax(0, 1fr));
  border-radius: var(--nu-r-cartao-g); overflow: hidden; background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
}
.dvt__next-card { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 20px 24px; }
.dvt__next-card + .dvt__next-card { border-left: 1px solid var(--nu-cartao-fio); }
.dvt__next-label { color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-medio); line-height: 1.35; overflow-wrap: anywhere; }
.dvt__next-value { color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-texto); letter-spacing: -0.02em; line-height: 1.25; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
/* a célula que é frase, não número */
.dvt__next-value--texto { color: var(--nu-gray); font-size: 15px; letter-spacing: 0; line-height: 1.45; }
@media (max-width: 640px) {
  .dvt__next-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dvt__next-card { padding: 16px 20px; }
  .dvt__next-card + .dvt__next-card { border-left: 0; }
  .dvt__next-card:nth-child(even) { border-left: 1px solid var(--nu-cartao-fio); }
  .dvt__next-card:nth-child(n + 3) { border-top: 1px solid var(--nu-cartao-fio); }
  /* o último sozinho na fileira ocupa as duas casas: nada de casa vazia */
  .dvt__next-card:last-child:nth-child(odd) { grid-column: 1 / -1; }
}
.dvt__miolo { max-width: 1080px; margin-left: auto; margin-right: auto; }
.dvt__avisos { max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0; min-width: 0; }
.dvt__agenda { margin-top: 8px; }
/* entre 641 e 760 as tabelas rolam dentro do cartão (a 1ª coluna presa): a célula não quebra a data em duas linhas;
   no celular (≤ 640) são linha de lista (colunasDoHistorico) */
@media (min-width: 641px) and (max-width: 760px) {
  .dvt__band-body :deep(.nu-tabela) :is(th, td), .dvt__avisos :deep(.nu-tabela) :is(th, td) { white-space: nowrap; }
}

.dvt__pares {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 32px;
  max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0; padding: 0; list-style: none; border-bottom: 1px solid var(--nu-cartao-fio);
}
.dvt__pares :deep(.nll__ic) { width: 28px; }
@media (max-width: 1023px) { .dvt__pares { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .dvt__pares { grid-template-columns: minmax(0, 1fr); } }

.dvt__blocos { padding: var(--nu-respiro-bloco) var(--nu-coluna) 0; }
.dvt__bloco { max-width: 1080px; margin: 0 auto; min-width: 0; }
.dvt__bloco + .dvt__bloco { margin-top: var(--nu-respiro-bloco); }
.dvt__bloco-h2 { margin: 0 0 var(--nu-respiro-titulo); color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; }
.dvt__bloco .dvt__prose { margin-top: 20px; }

/* faixa do código trocado, sobre o azul */
.dvt__renamed {
  display: flex; width: fit-content; max-width: 100%; margin: 20px 0 0; padding: 6px 12px;
  border-radius: var(--nu-r-pill); background: var(--nu-azul-botao); box-shadow: inset 0 0 0 1px var(--nu-azul-botao-fio); color: var(--nu-white);
  font-size: 13.5px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums;
}
.dvt__follow { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 20px; }
/* a linha de retorno do Seguir sobre o azul */
.dvt__follow :deep(.sga__msg--on) { color: var(--nu-white); }

/* aviso honesto no lugar da tabela (histórico vazio ou indisponível) */
.dvt__notice {
  max-width: 1080px; margin: 0 auto; padding: clamp(24px, 3vw, 32px); border-radius: var(--nu-r-cartao-g);
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
  color: var(--nu-gray-3); font-size: var(--nu-fs-md); line-height: 1.65; text-align: center;
}

/* prosa das bandas educacionais (mesma escala da calculadora de DY) */
.dvt__prose p { margin: 0 0 16px; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.6; }
.dvt__prose p:last-child { margin-bottom: 0; }

.dvt__grid-cards { max-width: 1080px; margin: clamp(32px, 4vw, 48px) auto 0; }
.dvt__cta { max-width: 1080px; margin: 12px auto 0; }
</style>
