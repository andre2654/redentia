<script setup lang="ts">
/**
 * /ranking/acoes-baratas — hub indexável das listas em que "barata" é a
 * cotação abaixo da fórmula (Graham, Bazin) ou P/VP baixo. A lista compacta
 * reusa useRanking e RankTable. Sem número da API, a lista não aparece.
 *
 * Desenho novo (R1Rankings, 07/12/2026): o topo azul com o maior upside
 * teórico de Graham e a régua da lista, o seletor, as listas de Graham e de
 * Bazin na tabela calma (dez linhas, as 50 no HTML), a conversa, "Como a conta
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
import type { RankingRowApi } from '~/types/rankings'
import type { LinhaCalma } from '~/utils/rankingCalmo'

definePageMeta({ azul: true, conversaPropria: true })

const grahamMeta = RANKINGS['mais-baratas-graham']!
const bazinMeta = RANKINGS['mais-baratas-bazin']!
// Bindings de topo: ref dentro de objeto comum não desempacota no template.
const { rows: grahamRows, columns: grahamColumns, pending: grahamPending } = useRanking(grahamMeta)
const { rows: bazinRows, columns: bazinColumns } = useRanking(bazinMeta)
const topoGraham = computed(() => topoDaLista(grahamRows.value, grahamColumns.value))
const topoBazin = computed(() => topoDaLista(bazinRows.value, bazinColumns.value))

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
          <NuxtLink to="/ranking/mais-baratas-graham" class="abh__ir">Ver a lista de Graham</NuxtLink>
        </template>
      </RankCalma>
      <RankCalma v-if="linhasBazin.length" class="abh__lista abh__lista--segunda" :linhas="linhasBazin" rotulo="Upside teórico" :pe="pe" titulo="A lista de Bazin">
        <template #topo>
          <h2 class="abh__h2">Topo da lista de Bazin</h2>
          <NuxtLink to="/ranking/mais-baratas-bazin" class="abh__ir">Ver a lista de Bazin</NuxtLink>
        </template>
      </RankCalma>

      <NuConversa
        class="abh__conversa" variante="linha" :contexto="contexto" placeholder="Pergunte sobre estas listas"
        :exemplos="['Pergunte sobre estas listas', 'O que é a fórmula de Graham?']"
        :sugestoes="ACOES_BARATAS_FAQ[0] ? [{ texto: ACOES_BARATAS_FAQ[0].q }] : false"
      />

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
        <p class="abh__mais-titulo">Mais sobre estas listas</p>
        <div class="abh__mais-cartao">
          <RankSanfona v-if="topoGraham" titulo="As cinco primeiras de Graham, com todas as colunas" nivel="h3">
            <p class="abh__dek">As cinco primeiras linhas da lista de Graham, com os números que a API já devolve. A lista inteira está na página do ranking.</p>
            <RankTable :rows="topoGraham.rows" :columns="topoGraham.columns" :primary="grahamMeta.primaryMetric" />
          </RankSanfona>
          <RankSanfona v-if="topoBazin" titulo="As cinco primeiras de Bazin, com todas as colunas" nivel="h3">
            <p class="abh__dek">As cinco primeiras linhas da lista de Bazin, com os números que a API já devolve. A lista inteira está na página do ranking.</p>
            <RankTable :rows="topoBazin.rows" :columns="topoBazin.columns" :primary="bazinMeta.primaryMetric" />
          </RankSanfona>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.abh { background: var(--nu-page); }
.abh__corpo { display: flex; flex-direction: column; padding: 28px var(--nu-coluna) clamp(56px, 6vw, 80px); }
.abh__intro { margin: 20px 0 0; max-width: 72ch; font-size: 16px; line-height: 1.55; color: var(--nu-gray); }
.abh__nota { margin: 8px 0 0; max-width: 72ch; font-size: 15px; line-height: 1.5; font-weight: var(--nu-w-forte); color: var(--nu-ink); }
.abh__lista { margin-top: 20px; }
.abh__lista--segunda { margin-top: 28px; }
.abh__h2 { margin: 0; padding: 14px 0; font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; color: var(--nu-ink); }
.abh__ir {
  display: inline-flex; align-items: center; height: 40px; padding: 0 16px; border-radius: var(--nu-r-pill); flex: none;
  border: 1px solid var(--nu-line-2); background: var(--nu-white); color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-forte); white-space: nowrap;
  transition: border-color var(--nu-dur-rapida) var(--nu-ease-cor), color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.abh__ir:hover { border-color: var(--nu-line); color: var(--nu-blue-text); }
.abh__ir:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.abh__conversa { margin-top: 28px; }
.abh__bloco { margin-top: 76px; }
.abh__mais-titulo { margin: 0 0 18px; font-size: 26px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.abh__mais-cartao { background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden; }
.abh__mais-cartao > :first-child { border-top: 0; }
.abh__mais-cartao :deep(.rsf__corpo) { max-width: none; }
.abh__dek { margin: 0 0 12px; }
@media (max-width: 1023px) {
  .abh__corpo { padding-top: 16px; }
  .abh__bloco { margin-top: 56px; }
  .abh__mais-titulo { font-size: 22px; margin-bottom: 14px; }
}
</style>
