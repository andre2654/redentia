<script setup lang="ts">
/**
 * /ranking/acoes-baratas — hub indexável das listas em que "barata" é a
 * cotação abaixo da fórmula (Graham, Bazin) ou P/VP baixo. A lista compacta
 * reusa useRanking e RankTable. Sem número da API, a lista não aparece.
 *
 * Desenho novo (R1Rankings, 07/12/2026): o topo azul com o maior upside
 * teórico de Graham e a régua da lista, o seletor, as listas de Graham e de
 * Bazin na tabela calma (dez linhas, as 50 no HTML), "Como a conta
 * é feita", as perguntas e "As listas" nos cartões dos irmãos. O texto e as
 * tabelas de antes (as cinco primeiras linhas com todas as colunas) seguem nas
 * sanfonas do fim.
 */
import { RANKINGS } from '~/content/rankings/registry'
import {
  ACOES_BARATAS_DESCRIPTION,
  ACOES_BARATAS_FAQ,
  ACOES_BARATAS_H1,
  ACOES_BARATAS_INTRO,
  ACOES_BARATAS_LINKS,
  ACOES_BARATAS_NOTA,
  ACOES_BARATAS_PATH,
  ACOES_BARATAS_TITLE,
} from '~/content/seo/acoes-baratas'
import { topoDaLista } from '~/utils/topoDaLista'
import { nomeDaEmpresa } from '~/utils/nomeB3'
import type { RankingColumnKey, RankingRowApi } from '~/types/rankings'
import type { LinhaCalma } from '~/utils/rankingCalmo'

definePageMeta({ azul: true })

const grahamMeta = RANKINGS['mais-baratas-graham']!
const bazinMeta = RANKINGS['mais-baratas-bazin']!
// Bindings de topo: ref dentro de objeto comum não desempacota no template.
const { rows: grahamRows, columns: grahamColumns, pending: grahamPending } = useRanking(grahamMeta)
const { rows: bazinRows, columns: bazinColumns } = useRanking(bazinMeta)
type Topo = { rows: RankingRowApi[]; columns: RankingColumnKey[] } | null
const topoGraham = computed<Topo>(() => topoDaLista(grahamRows.value, grahamColumns.value))
const topoBazin = computed<Topo>(() => topoDaLista(bazinRows.value, bazinColumns.value))

usePageSeo({
  title: ACOES_BARATAS_TITLE,
  description: ACOES_BARATAS_DESCRIPTION,
  path: ACOES_BARATAS_PATH,
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Rankings', path: '/rankings' },
    { name: 'Ações baratas', path: ACOES_BARATAS_PATH },
  ],
})

// ————— o desenho novo —————
const upside = RANKING_COLUMNS.upsidePct
const calmas = (rows: RankingRowApi[]): LinhaCalma[] => rows.map((row) => {
  const ticker = rankingTicker(row)
  const bruto = String(row.name ?? '').trim()
  return {
    ticker, nome: (bruto ? nomeDaEmpresa(bruto) : '') || ticker, href: `/asset/${ticker}`,
    valor: upside.format(row), bruto: upside.raw(row), preco: rankingPrice(row), sub: ticker, logo: true,
  }
})
const linhasGraham = computed(() => calmas(grahamRows.value))
const linhasBazin = computed(() => calmas(bazinRows.value))
const primeiro = computed(() => linhasGraham.value.find((l) => l.bruto != null) ?? null)
const pregao = computed(() => pregaoPorExtenso(rankingDataDate([...grahamRows.value, ...bazinRows.value])))
const pe = computed(() => `Ações. ${pregao.value ? `Atualizado depois do pregão de ${pregao.value}.` : 'Atualizado depois de cada pregão.'}`)
const regua = computed(() => {
  const p = primeiro.value
  const valores = linhasGraham.value.map((l) => l.bruto).filter((v): v is number => v != null)
  if (!p || valores.length < 2) return null
  return {
    valores,
    formato: formatoDaRegua('upsidePct'),
    etiqueta: `${p.nome}, 1º · ${p.valor}`,
    etiquetaCurta: `${p.nome} · ${p.valor}`,
    rotulo: `As ${valores.length} ações da lista de Graham numa régua de upside teórico. ${p.nome} lidera com ${p.valor}.`,
  }
})
const comoItens = [
  { termo: 'Graham', texto: 'Preço justo = √(22,5 × LPA × VPA). A lista ordena pela distância entre a cotação e esse preço, da maior para a menor.' },
  { termo: 'Bazin', texto: 'Preço justo = dividendo médio anual ÷ 6%. A lista ordena pela distância entre a cotação e esse teto.' },
  { termo: 'P/VP', texto: 'Não há uma lista só de P/VP. A lista de menores P/L ordena por outro múltiplo, o preço sobre o lucro.' },
]
const legenda = computed(() => {
  const p = primeiro.value
  if (!p) return null
  return { logo: p.ticker, forte: `${p.nome}, ${p.valor} a ${p.preco}.`, texto: 'É o 1º da lista de Graham.' }
})
const contexto = computed(() => ({
  rotulo: 'Este ranking',
  icone: 'rankings' as const,
  chat: {
    id: 'ranking:acoes-baratas', tipo: 'ranking', rotulo: 'Ações pelas fórmulas', rota: ACOES_BARATAS_PATH,
    texto: `Listas de Graham e Bazin. Graham: ${linhasGraham.value.slice(0, 5).map((l, i) => `${i + 1}º ${l.ticker} ${l.valor}`).join('; ')}. Bazin: ${linhasBazin.value.slice(0, 5).map((l, i) => `${i + 1}º ${l.ticker} ${l.valor}`).join('; ')}.`,
  },
}))
const listas = ACOES_BARATAS_LINKS.map((l) => ({ rotulo: l.title, resumo: l.sub, to: l.to }))
// a conversa mora no lançador do canto (ChatCanto): as duas listas vão junto quando ela abre
useChatDaPagina(() => ({
  contexto: contexto.value,
  sugestoes: ['O que é a fórmula de Graham?', ...(ACOES_BARATAS_FAQ[0] ? [ACOES_BARATAS_FAQ[0].q] : [])],
}))
const irmaos = irmaosDoRanking('acoes-baratas')
</script>

<template>
  <div class="abh">
    <RankAzul
      rotulo="O primeiro da lista de Graham"
      :trilha="[{ rotulo: 'Rankings', to: '/rankings' }, { rotulo: 'Ações pelas fórmulas' }]"
      :titulo="ACOES_BARATAS_H1"
      :numero="primeiro ? partesDoNumero(primeiro.valor) : null"
      :rotulo-numero="primeiro ? `${primeiro.valor}, ${primeiro.nome}` : undefined"
      :logo="primeiro?.ticker ?? null"
      :frase="primeiro ? `é o upside teórico de ${primeiro.nome} pela fórmula de Graham, o maior da lista.` : null"
      :regua="regua"
      :carregando="grahamPending && !primeiro"
    />

    <div class="abh__corpo">
      <RankSeletor atual="acoes-baratas" />

      <p class="abh__intro">{{ ACOES_BARATAS_INTRO }}</p>
      <p class="abh__nota" role="note">{{ ACOES_BARATAS_NOTA }}</p>

      <RankCalma v-if="linhasGraham.length" class="abh__lista" :linhas="linhasGraham" rotulo="Upside teórico" :pe="pe" titulo="A lista de Graham">
        <template #topo>
          <h2 class="abh__h2">Topo da lista de Graham</h2>
          <NuxtLink to="/ranking/mais-baratas-graham" class="nu-botao nu-botao--p nu-botao--contorno abh__ir">Ver a lista de Graham</NuxtLink>
        </template>
      </RankCalma>
      <RankCalma v-if="linhasBazin.length" class="abh__lista abh__lista--segunda" :linhas="linhasBazin" rotulo="Upside teórico" :pe="pe" titulo="A lista de Bazin">
        <template #topo>
          <h2 class="abh__h2">Topo da lista de Bazin</h2>
          <NuxtLink to="/ranking/mais-baratas-bazin" class="nu-botao nu-botao--p nu-botao--contorno abh__ir">Ver a lista de Bazin</NuxtLink>
        </template>
      </RankCalma>


      <RankComo
        class="abh__bloco" titulo="Como a conta é feita"
        intro="As duas listas comparam a cotação de hoje com um preço justo calculado por uma fórmula. O número da tabela é a distância entre os dois, em porcentagem da cotação."
        :itens="comoItens" :nota="ACOES_BARATAS_NOTA" :conta="CONTA_DA_METRICA.upsidePct" :legenda="legenda"
      />

      <RankPerguntas class="abh__bloco" titulo="Perguntas frequentes">
        <NuFaqAccordion :items="[...ACOES_BARATAS_FAQ]" />
      </RankPerguntas>

      <RankIrmaos class="abh__bloco" titulo="As listas" :itens="listas" />
      <RankIrmaos class="abh__bloco" :itens="irmaos" />

      <section class="abh__bloco" aria-label="Mais sobre estas listas">
        <div class="nu-secao__cabeca"><p class="nu-secao__titulo">Mais sobre estas listas</p></div>
        <div class="rsf-cartao abh__mais-cartao">
          <RankSanfona v-if="topoGraham" titulo="As cinco primeiras de Graham, com todas as colunas" nivel="h3">
            <p class="abh__dek">As cinco primeiras linhas da lista de Graham, com os números que a API já devolve. A lista inteira está na página do ranking.</p>
            <RankTable :rows="topoGraham.rows" :columns="topoGraham.columns" :primary="grahamMeta.primaryMetric" solto />
          </RankSanfona>
          <RankSanfona v-if="topoBazin" titulo="As cinco primeiras de Bazin, com todas as colunas" nivel="h3">
            <p class="abh__dek">As cinco primeiras linhas da lista de Bazin, com os números que a API já devolve. A lista inteira está na página do ranking.</p>
            <RankTable :rows="topoBazin.rows" :columns="topoBazin.columns" :primary="bazinMeta.primaryMetric" solto />
          </RankSanfona>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.abh { background: var(--nu-page); }
.abh__corpo { display: flex; flex-direction: column; padding: calc(var(--nu-respiro-bloco) / 2) var(--nu-coluna) var(--nu-respiro-pe); }
.abh__intro { margin: 24px 0 0; max-width: 72ch; font-size: var(--nu-fs-secao-dek); line-height: 1.6; color: var(--nu-gray); }
.abh__nota { margin: 8px 0 0; max-width: 72ch; font-size: 15px; line-height: 1.5; font-weight: var(--nu-w-medio); color: var(--nu-ink); }
.abh__lista { margin-top: 20px; }
.abh__lista--segunda { margin-top: 24px; }
/* o título do cartão (o H2 de antes, no tamanho de título de cartão) */
.abh__h2 { margin: 0; font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; color: var(--nu-ink); }
.abh__ir { flex: none; }
.abh__bloco { margin-top: var(--nu-respiro-bloco); }
.abh__dek { margin: 0 0 12px; }
</style>
