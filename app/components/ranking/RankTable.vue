<script setup lang="ts">
// Tabela do ranking — colunas fixas (#, Ativo com NuAssetLogo, Cotação) +
// colunas configuráveis por meta.columns (formatters em utils/rankings.ts).
// Linha inteira leva ao /asset/<ticker> (pela janelinha de espiar). tabular-nums em todo número.
// Mobile ≤760: o CONTAINER rola horizontal (a página nunca rola no eixo x).
//
// breakdown (só o redentia-score): coluna extra 'Ver posições'/'Ocultar' que
// expande a linha com os chips de posição (#N) nos 15 rankings que compõem o
// score (SCORE_BREAKDOWN_MAP em utils/rankings.ts) — portado da página
// dedicada da Redentia antiga (redentia-score.vue), inclusive o fallback
// 'Sem detalhes disponíveis para este ativo.'
//
// 2ª rodada da Aportou (11/11/2026): o ticker vai numa etiqueta carvão, a
// variação (colunas com sinal) num selo de raio 8, e a coluna da métrica do
// ranking (`primary`) vem logo depois do ativo, em destaque: é o número que a
// pessoa veio ver. No celular o ativo fica preso à esquerda e as outras colunas
// rolam por baixo dele, então esse número aparece sem arrastar. Os dados, as
// colunas e os links são os de antes; só a ordem das colunas põe a principal na frente.
//
// Robustez (11/11/2026): o detalhe do score abre com a altura animada e, numa
// troca de filtro, a lista de antes fica esmaecida (`ocupada`).
//
// Segunda passada (08/12/2026): a MESMA tabela do top 10 (RankCalma): o
// NuTabelaCartao com a `.nu-tabela` da base (cabeçalho 44 no creme, linhas
// 56, `#` à direita), o ativo como no R1 (nome em cima, código embaixo; o
// nome do pregão sai das colunas e da caixa alta pelo nomeDaEmpresa) e a
// variação em texto colorido, sem selo cheio. A linha inteira é o link do
// ativo (.nu-tabela__esticado); `solto` tira o cartão dentro da sanfona.
import type { RankingColumnKey, RankingRowApi } from '~/types/rankings'
import { nomeDaEmpresa } from '~/utils/nomeB3'

const props = defineProps<{
  rows: RankingRowApi[]
  columns: RankingColumnKey[]
  /** label da coluna change ('Hoje' default; '30d'/'12m' nos momentum). */
  changeLabel?: string
  /** habilita a coluna/linha de breakdown por ranking (redentia-score). */
  breakdown?: boolean
  /** a métrica do ranking: a coluna dela vem logo depois do ativo, em destaque */
  primary?: RankingColumnKey
  /** o dado novo está chegando (troca de filtro): a lista de agora fica, esmaecida */
  ocupada?: boolean
  /** sem o cartão (dentro da sanfona) */
  solto?: boolean
  /** quantas linhas aparecem fechada; o resto fica no HTML e abre no "Ver os N" do pé do cartão */
  visiveis?: number
  rotuloMais?: string
  rotuloMenos?: string
}>()
const aberta = ref(false)
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()

const expandedTicker = ref<string | null>(null)
function toggleBreakdown(ticker: string) {
  expandedTicker.value = expandedTicker.value === ticker ? null : ticker
}
function breakdownEntries(row: RankingRowApi): [string, number][] {
  return Object.entries(row.ranking_breakdown ?? {})
}

const defs = computed(() => {
  // Coluna que não é array (ref aninhada que o template não desempacotou)
  // não derruba a página: a tabela segue só com ativo e cotação.
  const cols = Array.isArray(props.columns) ? props.columns : []
  return cols.map((key) => ({
    key,
    def: RANKING_COLUMNS[key],
    label: key === 'change' && props.changeLabel ? props.changeLabel : RANKING_COLUMNS[key].label,
  }))
})
// a coluna principal (quando está entre as colunas) e as demais, na ordem de sempre
const principal = computed(() => defs.value.find((c) => c.key === props.primary) ?? null)
const demais = computed(() => defs.value.filter((c) => c.key !== principal.value?.key))
/** no celular, sem métrica principal: a cotação à direita e, embaixo, a variação (a 1ª coluna com sinal) */
const subCel = computed(() => (principal.value ? null : demais.value.find((c) => c.def.signed) ?? null))
/** #, ativo, cotação, as colunas e o detalhe (score) */
const totalDeColunas = computed(() => 3 + defs.value.length + (props.breakdown ? 1 : 0))
/** o nome que a gente fala: o do pregão sem as colunas da B3 e sem a caixa alta; sem nome, nada */
const nomeDe = (row: RankingRowApi) => { const bruto = String(row.name ?? '').trim(); return bruto ? nomeDaEmpresa(bruto) : '' }

/** a cor do texto das colunas com sinal (null = número sem cor; sem dado, sem cor) */
function seloDe(key: RankingColumnKey, row: RankingRowApi): 'alta' | 'queda' | 'zero' | null {
  const def = RANKING_COLUMNS[key]
  if (!def.signed) return null
  const v = def.raw(row)
  if (v == null) return null
  // o que arredonda para zero fica cinza
  if (Math.abs(v) < 0.05) return 'zero'
  return v < 0 ? 'queda' : 'alta'
}
</script>

<template>
  <NuTabelaCartao
    v-model:aberta="aberta" :solto="solto" :ocupada="ocupada" :visiveis="visiveis" :total="rows.length"
    :rotulo-mais="rotuloMais" :rotulo-menos="rotuloMenos ?? 'Ver menos'"
    rotulo-tabela="A tabela do ranking com todas as colunas" class="rkt"
  >
    <template #default="{ escondida }">
    <table class="nu-tabela rkt__tabela">
      <thead>
        <tr>
          <th class="nu-tabela__pos rkt__pos" scope="col">#</th>
          <th class="rkt__th--asset" scope="col">Ativo</th>
          <th v-if="principal" class="nu-tabela__num rkt__th--main" scope="col">{{ principal.label }}</th>
          <th class="nu-tabela__num" :class="{ 'nu-tabela__so-desk': principal }" scope="col">Cotação</th>
          <th v-for="c in demais" :key="c.key" class="nu-tabela__num nu-tabela__so-desk" scope="col">{{ c.label }}</th>
          <th v-if="breakdown" class="nu-tabela__num nu-tabela__so-desk" scope="col">Posições</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="(row, i) in rows" :key="rankingTicker(row) || i">
          <tr
            v-show="!escondida(i)"
            v-contexto-chat="{ id: `ranking-linha:${sobre}:${rankingTicker(row)}`, tipo: 'ranking', rotulo: rotuloCurto(`${i + 1}º ${rankingTicker(row)}${sobre ? ` · ${sobre}` : ''}`) }"
            class="nu-tabela__clicavel" :class="{ 'rkt__row--aberta': breakdown && expandedTicker === rankingTicker(row) }"
          >
            <td class="nu-tabela__pos rkt__pos">{{ i + 1 }}</td>
            <th scope="row" class="rkt__ativo-col">
              <NuxtLink :to="`/asset/${rankingTicker(row)}`" class="nu-tabela__ativo nu-tabela__esticado rkt__asset">
                <NuAssetLogo
                  :ticker="rankingTicker(row)" :letter="rankingTicker(row).charAt(0) || '?'"
                  tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)"
                  :size="32" :radius="10"
                />
                <span class="nu-tabela__ativo-texto">
                  <span class="nu-tabela__ativo-nome">{{ nomeDe(row) || rankingTicker(row) }}</span>
                  <span v-if="nomeDe(row)" class="nu-tabela__ativo-codigo">{{ rankingTicker(row) }}</span>
                </span>
              </NuxtLink>
            </th>
            <td v-if="principal" class="nu-tabela__num nu-tabela__principal" :class="seloDe(principal.key, row) ? `nu-tabela__var--${seloDe(principal.key, row)}` : undefined">{{ principal.def.format(row) }}<span class="nu-tabela__sub nu-tabela__so-cel">{{ rankingPrice(row) }}</span></td>
            <td class="nu-tabela__num" :class="{ 'nu-tabela__so-desk': principal }">{{ rankingPrice(row) }}<span v-if="!principal && subCel" class="nu-tabela__sub nu-tabela__so-cel" :class="seloDe(subCel.key, row) ? `nu-tabela__var--${seloDe(subCel.key, row)}` : undefined">{{ subCel.def.format(row) }}</span></td>
            <td v-for="c in demais" :key="c.key" class="nu-tabela__num nu-tabela__so-desk" :class="seloDe(c.key, row) ? `nu-tabela__var--${seloDe(c.key, row)}` : undefined">{{ c.def.format(row) }}</td>
            <td v-if="breakdown" class="nu-tabela__num nu-tabela__so-desk">
              <button
                type="button" class="rkt__abrir"
                :aria-expanded="expandedTicker === rankingTicker(row)"
                @click.stop="toggleBreakdown(rankingTicker(row))"
              >
                <span>{{ expandedTicker === rankingTicker(row) ? 'Ocultar' : 'Ver posições' }}</span>
                <svg class="rkt__abrir-v" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9.5 12 15.5 18 9.5" /></svg>
              </button>
            </td>
          </tr>
          <!-- o detalhe do score: a altura abre animada (o "o que muda de lugar" da robustez) -->
          <Transition name="rkt-dobra">
            <tr v-if="breakdown && expandedTicker === rankingTicker(row)" class="rkt__breakdown-row">
              <td class="rkt__breakdown-cell" :colspan="totalDeColunas">
                <div class="rkt__dobra">
                  <div class="rkt__dobra-in">
                    <span class="rkt__breakdown-label">Posições nos rankings que compõem o score</span>
                    <div v-if="breakdownEntries(row).length" class="rkt__breakdown-chips">
                      <NuxtLink
                        v-for="[slug, position] in breakdownEntries(row)" :key="slug"
                        :to="SCORE_BREAKDOWN_MAP[slug]?.url || '/rankings'" class="nu-pilula nu-pilula--contorno rkt__chip"
                      >
                        <span>{{ SCORE_BREAKDOWN_MAP[slug]?.title || slug }}</span>
                        <span class="rkt__chip-pos">#{{ position }}</span>
                      </NuxtLink>
                    </div>
                    <p v-else class="rkt__breakdown-empty">Sem detalhes disponíveis para este ativo.</p>
                  </div>
                </div>
              </td>
            </tr>
          </Transition>
        </template>
      </tbody>
    </table>
    </template>
  </NuTabelaCartao>
</template>

<style scoped>
/* a tabela é a da base (.nu-tabela); aqui só o detalhe do score e as colunas presas no celular */
.rkt__tabela .nu-tabela__num { white-space: nowrap; }
/* a tabela completa tem até nove colunas: entre colunas 16 (as pontas seguem 24), para caber na coluna de 1080 sem rolar */
.rkt__tabela th, .rkt__tabela td { padding-left: 14px; padding-right: 14px; }
.rkt__tabela tr > :first-child { padding-left: 24px; }
.rkt__tabela tr > :last-child { padding-right: 24px; }
.rkt.ntc--solto .rkt__tabela tr > :first-child { padding-left: 8px; }
.rkt.ntc--solto .rkt__tabela tr > :last-child { padding-right: 8px; }

/* o botão da coluna: carvão e calmo (são 50 iguais, um por linha), com a
   divisa que gira ao abrir; fica acima do link esticado da linha */
.rkt__abrir {
  position: relative; z-index: 2;
  display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin: -10px 0; padding: 0; border: 0; background: none; cursor: pointer;
  color: var(--nu-ink); font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
  transition: color var(--nu-dur-rapida) var(--nu-ease-cor), opacity var(--nu-dur-rapida) var(--nu-ease-cor);
}
.rkt__abrir span {
  text-decoration-line: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: transparent;
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.rkt__abrir:hover, .rkt__abrir[aria-expanded="true"] { color: var(--nu-blue-text); }
.rkt__abrir:hover span { text-decoration-color: currentColor; }
.rkt__abrir:active { opacity: .72; }
.rkt__abrir:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: var(--nu-r-tag); }
.rkt__abrir-v { flex: none; width: 16px; height: 16px; transition: transform var(--nu-dur-lenta) var(--nu-ease-troca); }
.rkt__abrir[aria-expanded="true"] .rkt__abrir-v { transform: rotate(180deg); }
/* a linha aberta fica acesa, emendada no detalhe dela */
.rkt__row--aberta > * { background-color: var(--nu-row-hover); }

.nu-tabela .rkt__breakdown-cell { height: auto; padding: 0; background: var(--nu-row-hover); }
/* a altura anima pela grade (0fr → 1fr): o conteúdo está inteiro, só a janela cresce */
.rkt__dobra { display: grid; grid-template-rows: 1fr; }
.rkt__dobra-in { min-height: 0; overflow: hidden; }
.rkt__dobra-in > * { margin-left: 24px; margin-right: 24px; }
.rkt__dobra-in > :first-child { margin-top: 16px; }
.rkt__dobra-in > :last-child { margin-bottom: 20px; }
.rkt-dobra-enter-active { animation: nu-surgir var(--nu-dur-lenta) var(--nu-ease-troca); }
.rkt-dobra-enter-active .rkt__dobra { animation: rkt-abre var(--nu-dur-lenta) var(--nu-ease-troca); }
.rkt-dobra-leave-active { animation: nu-surgir var(--nu-dur-media) var(--nu-ease-troca) reverse; }
.rkt-dobra-leave-active .rkt__dobra { animation: rkt-abre var(--nu-dur-media) var(--nu-ease-troca) reverse; }
@keyframes rkt-abre { from { grid-template-rows: 0fr; } to { grid-template-rows: 1fr; } }

.rkt__breakdown-label { display: block; margin-bottom: 12px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); line-height: 16px; }
.rkt__breakdown-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.rkt__chip { gap: 8px; }
.rkt__chip-pos { color: var(--nu-gray); font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.rkt__chip[aria-current] .rkt__chip-pos { color: inherit; }
.rkt__breakdown-empty { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); }

@media (prefers-reduced-motion: reduce) {
  .rkt-dobra-enter-active, .rkt-dobra-leave-active, .rkt-dobra-enter-active .rkt__dobra, .rkt-dobra-leave-active .rkt__dobra { animation: none; }
}
/* celular: a posição e o ativo presos à esquerda, o resto rola dentro do cartão.
   O detalhe aberto gruda na borda esquerda, na largura que se vê (100cqi). */
@media (min-width: 641px) and (max-width: 760px) {
  .rkt :deep(.ntc__rola) { container-type: inline-size; }
  .rkt :deep(.ntc__slot .nu-tabela) { min-width: 0; }
  .rkt__tabela .rkt__pos, .rkt__tabela .rkt__ativo-col, .rkt__tabela .rkt__th--asset { position: sticky; z-index: 1; background-color: var(--nu-white); }
  .rkt__tabela .rkt__pos { left: 0; }
  .rkt__tabela .rkt__ativo-col, .rkt__tabela .rkt__th--asset { left: 32px; box-shadow: inset -1px 0 0 var(--nu-cartao-fio); }
  .rkt__tabela thead .rkt__pos, .rkt__tabela thead .rkt__th--asset { background-color: var(--nu-tabela-cabeca); }
  .rkt__tabela .nu-tabela__ativo-nome { max-width: 132px; }
  .rkt__dobra-in { position: sticky; left: 0; width: 100cqi; }
  .rkt__row--aberta .rkt__pos, .rkt__row--aberta .rkt__ativo-col { background-color: var(--nu-row-hover); }
}
/* celular (≤ 640): a linha de lista da base. O ativo à esquerda; à direita a
   métrica do ranking e, embaixo, a cotação (ou, sem métrica, a cotação e a
   variação). As outras colunas e o "Ver posições" do score ficam no HTML, só no computador. */
@media (max-width: 640px) {
  .rkt__tabela tr > :first-child { padding-left: 16px; }
  .rkt__tabela tr > :last-child { padding-right: 16px; }
  .rkt__tabela tr > .nu-tabela__principal, .rkt__tabela tr > :is(th, td).nu-tabela__num:not(.nu-tabela__so-desk) { padding-right: 16px; }
}
</style>
