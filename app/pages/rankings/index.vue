<script setup lang="ts">
// /rankings — hub dos 22 rankings (PLANO-RANKINGS.md). Filtro por classe
// reativo a ?classe= (acoes|fiis|bdrs|renda-fixa) — o link do header chega
// filtrado.
//
// Desenho novo (R1Rankings, 07/12/2026): o mesmo desenho das páginas de
// ranking. O topo azul traz a maior nota do Aportou Score e a régua das 50
// notas; o seletor (links de verdade) com o filtro de classe ao lado; o
// Aportou Score na tabela calma (dez linhas, as 50 no HTML); a conversa; e os
// rankings por tema, em cartões que são links. As prévias de três linhas por
// cartão saíram: chegavam só depois de rolar (IntersectionObserver), fora do
// HTML do servidor; o nome e a descrição de cada ranking ficaram.
import type { RankingClasse, RankingMeta, RankingRowApi } from '~/types/rankings'
import { RANKINGS, RANKING_TEMAS } from '~/content/rankings/registry'
import { nomeDaEmpresa } from '~/utils/nomeB3'

definePageMeta({ azul: true, conversaPropria: true })

const route = useRoute()
const router = useRouter()

const ALL = Object.values(RANKINGS)

// ————— filtro por classe (?classe=) —————
const CLASSE_LABELS: Record<string, RankingClasse | null> = {
  'Todos': null,
  'Ações': 'acoes',
  'FIIs': 'fiis',
  'BDRs': 'bdrs',
  'Renda fixa': 'renda-fixa',
}
const pillItems = Object.keys(CLASSE_LABELS)
const opcoesDoTrilho = pillItems.map((l) => ({ valor: l, rotulo: l }))

const activeClasse = computed<RankingClasse | null>(() => {
  const q = String(route.query.classe ?? '')
  return (['acoes', 'fiis', 'bdrs', 'renda-fixa'] as const).includes(q as RankingClasse)
    ? (q as RankingClasse)
    : null
})
const filtroFiis = computed(() => activeClasse.value === 'fiis')
const activePill = computed(
  () => pillItems.find((l) => CLASSE_LABELS[l] === activeClasse.value) ?? 'Todos',
)
function setPill(label: string) {
  const classe = CLASSE_LABELS[label]
  const query = { ...route.query }
  if (classe) query.classe = classe
  else delete query.classe
  router.replace({ query })
}

const CHIP_LABEL: Record<RankingClasse, string> = {
  'acoes': 'Ações',
  'fiis': 'FIIs',
  'bdrs': 'BDRs',
  'renda-fixa': 'Renda fixa',
}

/** grupos por tema, já filtrados pela classe ativa (tema some se esvaziar). */
const grupos = computed(() =>
  RANKING_TEMAS
    .map((tema) => ({
      tema,
      items: ALL.filter(
        (m) => m.tema === tema && (!activeClasse.value || m.classe.includes(activeClasse.value)),
      ),
    }))
    .filter((g) => g.items.length > 0),
)

// ————— destaque: o Aportou Score (SSR), as 50 linhas da página dele —————
const { data: scoreTop, pending } = await useAsyncData(
  'rankings-hub-score-top50',
  async () => {
    try {
      // o mesmo pedido e a mesma seleção de linhas do /ranking/redentia-score
      const meta = RANKINGS['redentia-score']
      if (!meta) return []
      const resp = await fetchRanking('redentia-score', rankingFetchParams(meta, 'todos'))
      return rankingTable(resp.data ?? [], meta.columns, meta.primaryMetric, 50).rows
    } catch {
      return [] // degrade honesto: destaque some, hub continua
    }
  },
  { default: () => [] as RankingRowApi[] },
)

// ————— SEO —————
// /fiis é o hub educativo. Este filtro (?classe=fiis) fica com canonical
// /rankings: é uma vista da mesma página, não uma segunda URL indexável.
usePageSeo({
  title: 'Rankings da B3 2026: Top Ações, FIIs, BDRs e Tesouro',
  description: 'Todos os rankings da bolsa brasileira em um lugar: dividend yield, valor de mercado, Graham, Bazin, ROE, crescimento, Aportou Score e Tesouro Direto. Atualizados diariamente.',
  path: '/rankings',
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
  ],
  structuredData: [{
    '@type': 'ItemList',
    name: `Rankings da B3 - ${MARCA.nome}`,
    numberOfItems: ALL.length,
    itemListElement: ALL.map((m, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: m.title,
      url: `/ranking/${m.slug}`,
    })),
  }],
})

function cardTypes(meta: RankingMeta): string[] {
  return meta.classe.map((c) => CHIP_LABEL[c])
}

function contagemDoGrupo(g: { tema: string; items: RankingMeta[] }): number {
  const extra = (g.tema === 'Valuation e preço justo' ? 1 : 0) + (g.tema === 'Renda e dividendos' ? 1 : 0)
  return g.items.length + extra
}

// ————— o desenho novo: o Aportou Score no azul e na tabela calma —————
const score = RANKING_COLUMNS.score
const linhas = computed(() => scoreTop.value.map((row) => {
  const ticker = rankingTicker(row)
  const bruto = String(row.name ?? '').trim()
  return {
    ticker, nome: (bruto ? nomeDaEmpresa(bruto) : '') || ticker, href: `/asset/${ticker}`,
    valor: score.format(row), bruto: score.raw(row), preco: rankingPrice(row), sub: ticker, logo: true,
  }
}))
const primeiro = computed(() => linhas.value[0] ?? null)
const pregao = computed(() => pregaoPorExtenso(rankingDataDate(scoreTop.value)))
const regua = computed(() => {
  const p = primeiro.value
  const valores = linhas.value.map((l) => l.bruto).filter((v): v is number => v != null)
  if (!p || valores.length < 2) return null
  return {
    valores,
    formato: formatoDaRegua('score'),
    incluir: [100],
    etiqueta: `${p.nome}, 1º · ${p.valor}`,
    etiquetaCurta: `${p.nome} · ${p.valor}`,
    rotulo: `As ${valores.length} maiores notas do Aportou Score numa régua de 0 a 100. ${p.nome} lidera com ${p.valor}.`,
  }
})
const pe = computed(() => `Ações. ${pregao.value ? `Atualizado depois do pregão de ${pregao.value}.` : 'Atualizado depois de cada pregão.'}`)
const contexto = computed(() => ({
  rotulo: 'Os rankings',
  icone: 'rankings' as const,
  chat: {
    id: 'rankings', tipo: 'ranking', rotulo: 'Rankings da B3', rota: '/rankings',
    texto: `Rankings da B3. Aportou Score: ${linhas.value.slice(0, 10).map((l, i) => `${i + 1}º ${l.ticker} ${l.valor}`).join('; ')}.`,
  },
}))
</script>

<template>
  <div class="rkh">
    <RankAzul
      rotulo="A maior nota do Aportou Score"
      :trilha="[{ rotulo: 'Rankings' }]"
      titulo="Rankings da B3."
      :numero="primeiro ? partesDoNumero(primeiro.valor) : null"
      :rotulo-numero="primeiro ? `${primeiro.valor}, ${primeiro.nome}` : undefined"
      :logo="primeiro?.ticker ?? null"
      :frase="primeiro ? `é a nota de ${primeiro.nome} no Aportou Score, a maior da lista de hoje.` : null"
      :regua="regua"
      :carregando="pending && !primeiro"
    />

    <div class="rkh__corpo">
      <RankSeletor atual="todos">
        <template #lado>
          <NuTrilho :opcoes="opcoesDoTrilho" :model-value="activePill" rotulo="Filtrar rankings por classe" @update:model-value="setPill" />
        </template>
      </RankSeletor>

      <p class="rkh__lead">A B3 inteira ranqueada do maior pro menor: dividendos, tamanho, valuation, crescimento e o Aportou Score. Atualizado diariamente após o pregão.</p>

      <!-- ============ Destaque: o Aportou Score na tabela calma (SSR real) ============ -->
      <RankCalma
        v-if="linhas.length && !filtroFiis" v-contexto-chat="{ id: 'ranking:redentia-score', tipo: 'ranking', rotulo: 'Ranking · Aportou Score' }"
        class="rkh__lista" :linhas="linhas" rotulo="Aportou Score" :pe="pe" titulo="O Aportou Score"
      >
        <template #topo>
          <span class="rkh__spot">
            <h2 class="rkh__spot-title">Aportou Score.</h2>
            <span class="rkh__spot-sub">A nota de 0 a 100 que cruza 15 rankings fundamentalistas de uma vez. Quem aparece bem em vários, sobe. Quem só brilha em um, não.</span>
          </span>
          <NuxtLink to="/ranking/redentia-score" class="rkh__spot-cta">Ver o ranking completo</NuxtLink>
        </template>
      </RankCalma>

      <NuConversa
        class="rkh__conversa" variante="linha" :contexto="contexto" placeholder="Pergunte sobre os rankings"
        :exemplos="['Pergunte sobre os rankings', 'Quais ações pagam mais proventos?']"
        :sugestoes="[{ texto: 'O que é o Aportou Score?' }]"
      />

      <!-- ============ os rankings, por tema ============ -->
      <section class="rkh__grid-wrap" aria-label="Todos os rankings, por tema">
        <div v-for="g in grupos" :key="g.tema" v-contexto-chat="{ id: `rankings:${g.tema}`, tipo: 'ranking', rotulo: rotuloCurto(`Rankings · ${g.tema}`) }" class="rkh__group">
          <div class="rkh__group-head">
            <h2 class="rkh__group-title">{{ g.tema }}</h2>
            <NuSelo tom="contorno" class="rkh__group-n">{{ contagemDoGrupo(g) }} {{ contagemDoGrupo(g) === 1 ? 'ranking' : 'rankings' }}</NuSelo>
          </div>
          <div class="rkh__grid">
            <NuxtLink
              v-for="m in g.items" :key="m.slug" v-contexto-chat="{ id: `ranking:${m.slug}`, tipo: 'ranking', rotulo: rotuloCurto(`Ranking · ${m.title}`) }" :to="`/ranking/${m.slug}`"
              class="rkh__card"
            >
              <span class="rkh__card-textos">
                <h3 class="rkh__card-title">{{ m.title }}</h3>
                <span class="rkh__card-desc">{{ m.metaDescription }}</span>
                <span class="rkh__card-chips"><NuSelo v-for="t in cardTypes(m)" :key="t" tom="contorno" tamanho="p">{{ t }}</NuSelo></span>
              </span>
              <svg class="rkh__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
            </NuxtLink>
            <NuxtLink v-if="g.tema === 'Renda e dividendos'" to="/acoes-que-pagam-dividendos" class="rkh__card">
              <span class="rkh__card-textos">
                <h3 class="rkh__card-title">Ações que pagam dividendos</h3>
                <span class="rkh__card-desc">Dividend yield de 12 meses, último pagamento e meses com provento. Não é recomendação.</span>
                <span class="rkh__card-chips"><NuSelo tom="contorno" tamanho="p">Ações</NuSelo></span>
              </span>
              <svg class="rkh__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
            </NuxtLink>
            <NuxtLink v-if="g.tema === 'Valuation e preço justo'" to="/ranking/acoes-baratas" class="rkh__card">
              <span class="rkh__card-textos">
                <h3 class="rkh__card-title">Ações baratas</h3>
                <span class="rkh__card-desc">Cotação abaixo da fórmula de Graham ou de Bazin, ou P/VP baixo. Estimativa educacional, não é recomendação de investimento.</span>
                <span class="rkh__card-chips"><NuSelo tom="contorno" tamanho="p">Ações</NuSelo></span>
              </span>
              <svg class="rkh__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- ============ atalhos de sempre ============ -->
      <nav class="rkh__atalhos" aria-label="Outras listas">
        <NuLinkSeta to="/fiis">O que é um fundo imobiliário</NuLinkSeta>
        <NuLinkSeta to="/rankings/fiis">Rankings só de FIIs</NuLinkSeta>
        <NuLinkSeta to="/rankings/small-caps">Small caps por valor de mercado</NuLinkSeta>
        <NuLinkSeta to="/acoes-que-pagam-dividendos">Ações que pagam dividendos</NuLinkSeta>
        <NuLinkSeta to="/institucional/how-works">Ver como funciona a Aportou</NuLinkSeta>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.rkh { background: var(--nu-page); }
.rkh__corpo { display: flex; flex-direction: column; padding: 28px var(--nu-coluna) clamp(56px, 6vw, 80px); }
.rkh__lead { margin: 20px 0 0; max-width: 72ch; font-size: 16px; line-height: 1.55; color: var(--nu-gray); }
.rkh__lista { margin-top: 16px; }
.rkh__conversa { margin-top: 28px; }

/* o cabeçalho do cartão do score */
.rkh__spot { display: flex; flex-direction: column; gap: 2px; padding: 14px 0; min-width: 0; }
.rkh__spot-title { margin: 0; font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; color: var(--nu-ink); }
.rkh__spot-sub { font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
.rkh__spot-cta {
  display: inline-flex; align-items: center; height: 42px; padding: 0 18px; border-radius: var(--nu-r-pill); flex: none;
  background: var(--nu-blue); color: var(--nu-white); font-size: 14.5px; font-weight: var(--nu-w-forte); white-space: nowrap;
  box-shadow: 0 10px 22px -12px rgba(37, 99, 235, .9), inset 0 1px 0 rgba(255, 255, 255, .2);
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.rkh__spot-cta:hover { background: var(--nu-blue-text); }
.rkh__spot-cta:active { transform: scale(.97); }
.rkh__spot-cta:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }

/* os temas: o título do quadro (26px) e os cartões brancos dos irmãos, com a descrição */
.rkh__grid-wrap { margin-top: 76px; }
.rkh__group + .rkh__group { margin-top: 56px; }
.rkh__group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; margin: 0 0 18px; }
.rkh__group-title { margin: 0; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.rkh__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.rkh__card {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; min-width: 0; padding: 18px 20px;
  background: var(--nu-white); border-radius: 16px; box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida);
}
.rkh__card:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.rkh__card:active { transform: scale(.99); }
.rkh__card-textos { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.rkh__card-title { margin: 0; font-size: 15.5px; font-weight: var(--nu-w-forte); color: var(--nu-ink); transition: color var(--nu-dur-rapida) var(--nu-ease-cor); }
.rkh__card-desc {
  font-size: 13.5px; line-height: 1.45; color: var(--nu-gray);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.rkh__card-chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.rkh__seta { flex: none; margin-top: 2px; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-rapida) var(--nu-ease-cor); }
@media (hover: hover) {
  .rkh__card:hover { transform: translateY(-2px); }
  .rkh__card:hover .rkh__card-title { color: var(--nu-blue-text); }
  .rkh__card:hover .rkh__seta { transform: translateX(3px); color: var(--nu-ink); }
}
.rkh__atalhos { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px 28px; margin-top: 56px; }
.rkh__atalhos :deep(.nls) { margin: 0; }
@media (max-width: 1023px) {
  .rkh__corpo { padding-top: 16px; }
  .rkh__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .rkh__grid-wrap { margin-top: 56px; }
  .rkh__group-title { font-size: 22px; }
}
@media (max-width: 760px) {
  .rkh__grid { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .rkh__spot-cta { justify-content: center; height: 48px; }
}
@media (prefers-reduced-motion: reduce) { .rkh__card:hover, .rkh__card:active, .rkh__card:hover .rkh__seta { transform: none; } }
</style>
