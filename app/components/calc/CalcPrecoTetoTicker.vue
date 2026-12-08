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
import { robotsDePrecoTeto } from '~/content/seo/preco-teto-indexaveis'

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
  throw createError({
    statusCode: status === 404 ? 404 : 503,
    statusMessage: status === 404 ? (err?.statusMessage || `Ativo ${ticker} não encontrado`) : 'Dados temporariamente indisponíveis',
    fatal: true,
  })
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
  usePageSeo({
    title: v.title,
    description: v.description,
    path: `/calculadora/preco-teto/${v.ticker}`,
    dateModified: v.dataISO,
    robots: robotsDePrecoTeto(v.ticker),
    breadcrumbs: trilha,
  })
}

// site novo (07/12/2026): o topo azul e a conversa da própria página (o
// definePageMeta com azul e conversaPropria mora no [metodo].vue)
const { perfil } = useMoldura()

const brl = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)

const metodos = computed(() => {
  const v = view.value
  return [
    { nome: 'Bazin', valor: v.bazin, formula: 'Dividendo ÷ 0,06', indisponivel: false },
    { nome: 'Graham', valor: v.graham, formula: '√(22,5 × LPA × VPA)', indisponivel: false },
    { nome: 'P/L setorial', valor: v.plSetorial, formula: 'LPA × P/L do setor', indisponivel: v.sectorPLFonte === 'ausente' },
    { nome: 'Valor patrimonial', valor: v.vpaTeto, formula: 'VPA × 1,5', indisponivel: false },
  ]
})
</script>

<template>
  <div v-if="data" class="ptt">
    <!-- ============ Site novo (07/12/2026, ZPrecoTeto): o topo azul da preço teto.
         O H1 de sempre abre o azul; a média dos métodos é o número gigante
         (um <p>), com a régua "Hoje · Teto"; a cotação e o nome ficam ao lado.
         Os textos, a ordem dos títulos e a conta são os de antes. ============ -->
    <NuAzul :rotulo="`Preço teto de ${view.ticker}`" :encaixe="false" class="ptt__azul">
      <template #linha-topo>
        <NuTrilha :crumbs="trilha" class="ptt__trilha" />
      </template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <template #numero>
        <div class="ptt__cabeca">
          <h1 class="ptt__h1 nu-t4-in">Preço teto {{ view.ticker }} hoje</h1>
          <p class="ptt__lead nu-t4-in">{{ view.resposta }}</p>
        </div>
        <div v-if="view.consenso > 0" class="ptt__media">
          <div class="ptt__kicker">Média dos métodos</div>
          <NuAzulNumero moeda="R$" :valor="brl(view.consenso).replace(/^R\$\s*/, '')" :rotulo="`Média dos métodos: ${brl(view.consenso)}`" />
        </div>
      </template>
      <template #lado>
        <div class="ptt__lado">
          <div class="ptt__kicker">Cotação</div>
          <div class="ptt__big">{{ brl(view.preco) }}</div>
          <p class="ptt__nome">{{ view.nome }}<template v-if="view.setorNome"> · {{ view.setorNome }}</template></p>
          <p v-if="view.consenso > 0" class="ptt__nome ptt__nome--nota">Média de Bazin, Graham, P/L setorial e VPA, quando há número.</p>
          <p v-if="view.dataTexto" class="ptt__updated">Atualizado em {{ view.dataTexto }}</p>
        </div>
      </template>
      <CalcReguaTeto v-if="view.consenso > 0" :preco="view.preco" :teto="view.consenso" />
    </NuAzul>

    <section class="ptt__nums">
      <ul class="ptt__methods">
        <li v-for="m in metodos" :key="m.nome">
          <span class="ptt__method-name">{{ m.nome }}</span>
          <span class="ptt__method-formula">{{ m.formula }}</span>
          <span class="ptt__method-value">{{ m.valor > 0 ? brl(m.valor) : (m.indisponivel ? 'Indisponível' : 'Não se aplica') }}</span>
        </li>
      </ul>
      <p class="ptt__aviso">Estimativa educacional, não é recomendação. O preço teto é a conta dos métodos sobre os números dos últimos 12 meses, não uma previsão.</p>
      <!-- Identidade nova (07/12/2026): os quatro convites eram quatro cartões
           creme do mesmo peso, soltos. Agora, depois de um fio, um rótulo só
           ("Acompanhe {ticker}") e três painéis iguais (o alerta e a
           newsletter lado a lado; o acompanhar numa linha), com botões de
           contorno ou carvão. O único botão azul da página é o "Conectar
           carteira", por último, separado por outro fio: é o passo que leva à
           assinatura. A ordem no HTML é a de antes (os testes a protegem). -->
      <p class="ptt__acompanhe">Acompanhe {{ view.ticker }}</p>
      <!-- O mesmo bloco do hub (CalcCapturaTeto): o alvo é a média já
           calculada nesta página. Deslogado segue para /login?redirect=...&alerta=...;
           logado grava o aviso. Sem barra fixa: o chat já ocupa a base. -->
      <div class="ptt__alerta">
        <CalcCapturaTeto :ticker="view.ticker" :alvo="view.consenso > 0 ? view.consenso : null" />
      </div>
      <CalcConvitePrecoTeto :ticker="view.ticker" :alvo="view.consenso > 0 ? view.consenso : null" />
      <!-- O alerta acima fica intacto. Este card é a faixa de conectar a
           carteira, ainda no resultado e antes do FAQ e do "Veja também". -->
      <CtaConectarCarteira
        class="ptt__conectar"
        titulo="Rode 2.000 cenários com a sua carteira"
        corpo="Conecte pelo Open Finance, só leitura, e veja a simulação nos próximos 5 anos com os seus números. É simulação, não promessa de rendimento."
        to="/assinar?quiz=1&de=preco-teto"
      />
    </section>

    <div class="ptt__conversa">
      <p class="ptt__conversa-titulo">Ficou com dúvida sobre o teto? Pergunte.</p>
      <NuConversa
        :largura="820" :contexto="{ rotulo: view.ticker, ticker: view.ticker }"
        :exemplos="[perguntaDoTeto(view.ticker, view.preco, view.consenso, brl(view.consenso))]"
        :sugestoes="[{ texto: `De onde vêm os proventos de ${view.ticker}?`, ticker: view.ticker }, { texto: `E se ${view.ticker} pagar menos no ano que vem?`, ticker: view.ticker }]"
      />
    </div>

    <section v-if="view.tabela.length" class="ptt__table-sec">
      <h2 class="ptt__h2">Preço teto de {{ view.ticker }} para DY de 4% a 12%</h2>
      <p class="ptt__dek">Cada linha divide o dividendo de renda de 12 meses ({{ brl(view.dividendo) }} por {{ view.unidade }}) pelo yield da coluna. A linha de 6% é o método de Bazin.</p>
      <div class="ptt__scroll nu-cartao-b">
        <table class="ptt__table nu-tabela">
          <caption class="ptt__caption">Preço teto de {{ view.ticker }} por dividend yield desejado</caption>
          <thead>
            <tr>
              <th scope="col">Dividend yield</th>
              <th scope="col" class="nu-tabela__num">Preço teto</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="linha in view.tabela" :key="linha.pct" :class="{ 'ptt__row--bazin nu-tabela__marcada': linha.bazin }">
              <th scope="row">{{ linha.pct }}%</th>
              <td class="nu-tabela__num">
                {{ brl(linha.teto) }}
                <span v-if="linha.bazin" class="ptt__tag nu-pilula nu-pilula--azul">Bazin</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="ptt__passos">
      <h2 class="ptt__h2">Como o preço teto de {{ view.ticker }} é calculado</h2>
      <ol class="ptt__steps">
        <li v-for="passo in view.passos" :key="passo.titulo">
          <h3 class="ptt__h3">{{ passo.titulo }}</h3>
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

    <section class="ptt__faq">
      <h2 class="ptt__h2">Perguntas frequentes</h2>
      <NuFaqAccordion :items="view.faq" surface="white" />
      <p v-if="view.dataTexto" class="ptt__updated ptt__updated--end">Atualizado em {{ view.dataTexto }}</p>
    </section>
    <NuVejaTambem :links="veja" />
    <NuAcompanheAndre lugar="calculadora" />
  </div>
</template>

<style scoped>
/* Identidade nova (07/12/2026): as faixas bege de borda a borda saíram. Cada
   bloco é uma seção do canvas na régua da coluna (a mesma do azul e do cartão
   dos métodos), com 112px de respiro em cima e o título de 30px à esquerda. */
.ptt__table-sec, .ptt__passos, .ptt__texto, .ptt__faq {
  padding: var(--nu-respiro-secao) var(--nu-coluna) 0;
}

/* ——— site novo (07/12/2026, ZPrecoTeto): o topo azul ——— */
section.ptt__azul.naz { padding-bottom: 136px; }
.ptt__trilha :deep(.ntr__link), .ptt__trilha :deep(.ntr__aqui) { min-height: 40px; color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-texto); }
.ptt__trilha :deep(.ntr__aqui) { color: var(--nu-white); }
.ptt__trilha :deep(.ntr__link:hover) { color: var(--nu-white); }
.ptt__trilha :deep(.ntr__link:focus-visible) { outline-color: var(--nu-white); }
.ptt__trilha :deep(.ntr__sep) { color: var(--nu-azul-apoio); opacity: .7; }
.ptt__h1 { margin: 22px 0 0; color: var(--nu-white); font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.005em; line-height: 1.35; }
.ptt__lead { margin: 6px 0 0; max-width: 640px; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; animation-delay: .1s; }
.ptt__media { margin-top: 20px; }
.ptt__media .ptt__kicker { margin-bottom: 10px; }
.ptt__lado { width: 400px; max-width: 100%; }
.ptt__kicker { color: var(--nu-azul-apoio); font-size: 13px; font-weight: var(--nu-w-medio); letter-spacing: 0.08em; text-transform: uppercase; }
.ptt__big { margin-top: 6px; color: var(--nu-white); font-size: 28px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; line-height: 1.1; font-variant-numeric: tabular-nums; }
.ptt__nome { margin: 8px 0 0; color: var(--nu-white); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.ptt__nome--nota { color: var(--nu-azul-apoio); font-size: 13.5px; }
.ptt__updated { margin: 10px 0 0; color: var(--nu-azul-apoio); font-size: 13px; font-weight: var(--nu-w-medio); }
.ptt__faq .ptt__updated { color: var(--nu-gray); font-size: var(--nu-fs-sm); }
.ptt__updated--end { margin-top: 28px; }
.ptt__p, .ptt__dek {
  margin: 12px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-secao-dek);
  font-weight: var(--nu-w-texto); line-height: 1.6; max-width: 720px;
}
.ptt__dek { margin-top: 8px; }

/* o cartão dos métodos, encaixado na borda do azul (o cartão da conta do quadro) */
.ptt__nums {
  position: relative; z-index: 2; margin: -96px var(--nu-coluna) 0; padding: 28px 32px 32px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g);
  box-shadow: var(--nu-cartao-sombra-azul);
  /* os painéis de dentro (alerta, newsletter, acompanhar, conectar) no creme do canvas */
  --nu-cream: var(--nu-painel);
}
.ptt__conversa { padding: 30px var(--nu-coluna) 24px; }
.ptt__conversa-titulo { margin: 0 0 18px; text-align: center; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; }
@media (max-width: 1023px) {
  section.ptt__azul.naz { padding-bottom: 72px; }
  .ptt__h1 { margin-top: 10px; font-size: 14px; }
  .ptt__lead { font-size: 13.5px; }
  .ptt__big { font-size: 22px; }
  .ptt__lado { width: 100%; }
  .ptt__nums { margin-top: -56px; padding: 20px 20px 22px; border-radius: 20px; }
  .ptt__conversa-titulo { text-align: left; font-size: 20px; }
}

/* os quatro métodos numa régua só (sem cartão creme): nome, conta e valor,
   separados por fios; o valor em 24px/500, o número que se lê primeiro */
.ptt__methods {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0; padding: 0; list-style: none;
}
.ptt__methods li { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding: 2px 20px; }
.ptt__methods li:first-child { padding-left: 0; }
.ptt__methods li + li { border-left: 1px solid var(--nu-cartao-fio); }
.ptt__method-name { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.ptt__method-formula { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.ptt__method-value { margin-top: 6px; color: var(--nu-ink); font-size: 24px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; line-height: 1.15; font-variant-numeric: tabular-nums; }
.ptt__aviso {
  margin: 20px 0 0; max-width: 720px; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.5;
}
/* o rótulo do grupo de convites, depois de um fio */
.ptt__acompanhe {
  margin: 24px 0 0; padding-top: 24px; border-top: 1px solid var(--nu-cartao-fio);
  color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em;
}
/* alerta do hub, logo abaixo do resultado. Em 1440 os dois painéis dividem a
   linha; em 390 empilham (minmax com 100%). O creme do painel herda o
   remapeamento desta seção, o mesmo dos outros painéis daqui. */
.ptt__alerta { min-width: 0; }
.ptt__alerta :deep(.cct) {
  grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  margin-top: 14px;
}
.ptt__alerta :deep(.cct__bloco),
.ptt__alerta :deep(.cct__titulo),
.ptt__alerta :deep(.cct__texto) { min-width: 0; overflow-wrap: break-word; }
.ptt__conectar { min-width: 0; max-width: 100%; margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--nu-cartao-fio); }

.ptt__h2 {
  margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-secao);
  font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; max-width: 720px; text-wrap: balance;
}
/* a tabela calma do canvas (.nu-tabela no .nu-cartao-b): na coluna, 560px no máximo */
.ptt__scroll { max-width: 560px; margin-top: var(--nu-respiro-titulo); overflow: hidden; }
.ptt__table th:first-child, .ptt__table td:first-child { width: 50%; }
.ptt__tag { margin-left: 8px; height: 22px; padding: 0 9px; font-size: 12px; vertical-align: 1px; }

.ptt__steps { margin: var(--nu-respiro-titulo) 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 22px; max-width: 68ch; }
.ptt__h3 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.ptt__steps p { margin: 8px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; }
.ptt__faq .ptt__h2 { margin-bottom: var(--nu-respiro-titulo); }

.ptt__links { display: flex; flex-wrap: wrap; gap: 10px 18px; margin-top: 22px; }
.ptt__links a { color: var(--nu-blue-text); font-size: 15px; font-weight: var(--nu-w-medio); }
.ptt__links a:hover { text-decoration: underline; text-underline-offset: 3px; }
.ptt__rel { margin-top: 36px; }
.ptt__rel .ptt__links { margin-top: 16px; }
/* celular: os quatro métodos em 2 × 2, com os fios no meio; os painéis com menos respiro */
@media (max-width: 1023px) {
  .ptt__methods { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ptt__methods li, .ptt__methods li:first-child { padding: 12px 12px 14px 0; }
  .ptt__methods li + li { border-left: 0; }
  .ptt__methods li:nth-child(even) { padding-left: 16px; border-left: 1px solid var(--nu-cartao-fio); }
  .ptt__methods li:nth-child(n+3) { border-top: 1px solid var(--nu-cartao-fio); }
  .ptt__method-value { font-size: 20px; }
  .ptt__alerta :deep(.cct__bloco), .ptt__nums :deep(.ptc), .ptt__nums :deep(.ccc__bloco) { padding: 18px; }
}
</style>
