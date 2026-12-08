<script setup lang="ts">
// /rankings — hub dos 22 rankings (PLANO-RANKINGS.md). Filtro por classe
// reativo a ?classe= (acoes|fiis|bdrs|renda-fixa) — o link do header chega
// filtrado.
//
// Desenho novo (R1Rankings, 07/12/2026): o mesmo desenho das páginas de
// ranking. O topo azul traz a maior nota do Aportou Score e a régua das 50
// notas; o seletor (links de verdade) com o filtro de classe ao lado; o
// Aportou Score na tabela calma (dez linhas, as 50 no HTML); e os
// rankings por tema, em cartões que são links. As prévias de três linhas por
// cartão saíram: chegavam só depois de rolar (IntersectionObserver), fora do
// HTML do servidor; o nome e a descrição de cada ranking ficaram.
import type { RankingClasse, RankingRowApi } from '~/types/rankings'
import { RANKINGS, RANKING_TEMAS } from '~/content/rankings/registry'
import { nomeDaEmpresa } from '~/utils/nomeB3'

definePageMeta({ azul: true })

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
// a conversa mora no lançador do canto (ChatCanto): os rankings vão junto quando ela abre
useChatDaPagina(() => ({ contexto: contexto.value, sugestoes: ['O que é o Aportou Score?', 'Quais ações pagam mais proventos?'] }))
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
      <!-- uma fileira só: os rankings (links); o filtro de classe mora na lista de rankings, lá embaixo -->
      <RankSeletor atual="todos" />

      <p class="rkh__lead">A B3 inteira ranqueada do maior pro menor: dividendos, tamanho, valuation, crescimento e o Aportou Score. Atualizado diariamente após o pregão.</p>

      <!-- ============ Destaque: o Aportou Score na tabela (SSR real) ============ -->
      <RankCalma
        v-if="linhas.length && !filtroFiis" v-contexto-chat="{ id: 'ranking:redentia-score', tipo: 'ranking', rotulo: 'Ranking · Aportou Score' }"
        class="rkh__lista" :linhas="linhas" rotulo="Aportou Score" :pe="pe" titulo="O Aportou Score"
      >
        <template #topo>
          <span class="rkh__spot">
            <h2 class="rkh__spot-title">Aportou Score.</h2>
            <span class="rkh__spot-sub">A nota de 0 a 100 que cruza 15 rankings fundamentalistas de uma vez. Quem aparece bem em vários, sobe. Quem só brilha em um, não.</span>
          </span>
          <NuBotaoSeta to="/ranking/redentia-score" tamanho="p" class="rkh__spot-cta">Ver o ranking completo</NuBotaoSeta>
        </template>
      </RankCalma>

      <!-- ============ os rankings, por tema ============ -->
      <section class="rkh__grid-wrap" aria-label="Todos os rankings, por tema">
        <NuFiltro :opcoes="opcoesDoTrilho" :model-value="activePill" rotulo="Filtrar rankings por classe" class="rkh__filtro" @update:model-value="setPill(String($event))" />
        <div v-for="g in grupos" :key="g.tema" v-contexto-chat="{ id: `rankings:${g.tema}`, tipo: 'ranking', rotulo: rotuloCurto(`Rankings · ${g.tema}`) }" class="rkh__group">
          <div class="nu-secao__cabeca"><h2 class="nu-secao__titulo">{{ g.tema }}</h2></div>
          <div class="nu-grade-cartoes rkh__grid">
            <NuCartaoLink
              v-for="m in g.items" :key="m.slug" v-contexto-chat="{ id: `ranking:${m.slug}`, tipo: 'ranking', rotulo: rotuloCurto(`Ranking · ${m.title}`) }"
              :to="`/ranking/${m.slug}`" :titulo="m.title" :texto="m.metaDescription" tag="h3" class="rkh__card"
            />
            <NuCartaoLink
              v-if="g.tema === 'Renda e dividendos'" to="/acoes-que-pagam-dividendos" titulo="Ações que pagam dividendos"
              texto="Dividend yield de 12 meses, último pagamento e meses com provento. Não é recomendação." tag="h3" class="rkh__card"
            />
            <NuCartaoLink
              v-if="g.tema === 'Valuation e preço justo'" to="/ranking/acoes-baratas" titulo="Ações baratas"
              texto="Cotação abaixo da fórmula de Graham ou de Bazin, ou P/VP baixo. Estimativa educacional, não é recomendação de investimento." tag="h3" class="rkh__card"
            />
          </div>
        </div>
      </section>

      <!-- ============ atalhos de sempre ============ -->
      <NuVejaTambem
        forma="linha" titulo="Outras listas" :regua="false" class="rkh__atalhos"
        :itens="[
          { titulo: 'O que é um fundo imobiliário', to: '/fiis' },
          { titulo: 'Rankings só de FIIs', to: '/rankings/fiis' },
          { titulo: 'Small caps por valor de mercado', to: '/rankings/small-caps' },
          { titulo: 'Ações que pagam dividendos', to: '/acoes-que-pagam-dividendos' },
          { titulo: 'Ver como funciona a Aportou', to: '/institucional/how-works' },
        ]"
      />
    </div>
  </div>
</template>

<style scoped>
.rkh { background: var(--nu-page); }
.rkh__corpo { display: flex; flex-direction: column; padding: calc(var(--nu-respiro-bloco) / 2) var(--nu-coluna) var(--nu-respiro-pe); }
.rkh__lead { margin: 24px 0 0; max-width: 72ch; font-size: var(--nu-fs-secao-dek); line-height: 1.6; color: var(--nu-gray); }
.rkh__lista { margin-top: 20px; }

/* o cabeçalho do cartão do score: o título do cartão (o H2 de antes) e o apoio */
.rkh__spot { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.rkh__spot-title { margin: 0; font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; color: var(--nu-ink); }
.rkh__spot-sub { font-size: 14px; line-height: 1.45; color: var(--nu-gray); }
.rkh__spot-cta { flex: none; }

/* os temas: o filtro de classe da lista, o título de seção (30) e a grade de cartões de link */
.rkh__grid-wrap { margin-top: var(--nu-respiro-bloco); }
.rkh__filtro { margin-bottom: 8px; }
.rkh__group { margin-top: var(--nu-respiro-bloco); }
.rkh__filtro + .rkh__group { margin-top: 32px; }
.rkh__card :deep(.ncl__texto) { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.rkh__atalhos { margin-top: var(--nu-respiro-bloco); }
@media (max-width: 760px) {
  .rkh__spot-cta { align-self: stretch; }
}
</style>
