<script setup lang="ts">
// O extrato usa a mesma seleção de período e de tipo para a lista e o total.
import { direcao } from '~/utils/resultadoDaCarteira'
import type { CarteiraMovementsVM, CarteiraMovementVM } from '~/types/carteira'
import type { SeloImposto } from '~/types/carteiraVisao'
import { SELO } from '~/utils/impostoVisao'

// selos (a /carteira nova, 07/11/2026): o selo do imposto do mês de cada venda,
// pela chave 'AAAA-MM|TICKER' do histórico do imposto; venda fora dele fica sem
const props = defineProps<{ movements: CarteiraMovementsVM; selos?: Record<string, SeloImposto>; inicial?: string; completo?: boolean; porAtivo?: boolean }>()
const { hidden } = useHiddenValues()
const seloDe = (e: CarteiraMovementVM): SeloImposto | null =>
  (e.badge === 'Venda' && e.mes ? props.selos?.[`${e.mes}|${e.ticker}`] ?? null : null)

const TABS = ['Tudo', 'Compras', 'Vendas', 'Proventos'] as const
const tab = ref(props.inicial ?? 'Tudo')
const ordem = ref('recentes')
const expanded = ref(!!props.completo)

const BADGE_OF: Record<string, CarteiraMovementVM['badge'] | null> = {
  Tudo: null, Compras: 'Compra', Vendas: 'Venda', Proventos: 'Provento',
}

const pool = computed(() => (expanded.value ? props.movements.allEvents : props.movements.monthEvents))
const tipos = computed(() => TABS.filter(t => !BADGE_OF[t] || props.movements.allEvents.some(e => e.badge === BADGE_OF[t])))
const rows = computed(() => {
  const want = BADGE_OF[tab.value]
  const itens = want ? pool.value.filter((e) => e.badge === want) : pool.value
  if (ordem.value === 'antigas') return [...itens].reverse()
  if (ordem.value === 'valor') return [...itens].sort((a,b) => Math.abs(b.valRaw) - Math.abs(a.valRaw))
  return itens
})
const countLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'operação' : 'operações'}`)
const periodLabel = computed(() => (expanded.value ? 'Últimos 12 meses' : props.movements.monthLabel))
const saldoLabel = computed(() => tab.value === 'Tudo' ? 'Saldo' : 'Total')
const saldo = computed(() => rows.value.reduce((s, linha) => s + linha.valRaw, 0))
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', signDisplay: 'exceptZero' })

function descricao(e: CarteiraMovementVM) {
  const texto = e.sub.replace(/\bPM (?=R\$)/, 'preço médio ')
  return hidden.value ? texto.replace(/R\$\s?[\d.,]+/g, 'R$ ••') : texto
}
const maskVal = (e: CarteiraMovementVM) => (hidden.value ? (e.valRaw < 0 ? '-R$ ••' : '+R$ ••') : e.val)
const saldoMasked = computed(() => hidden.value ? 'R$ ••' : moeda.format(saldo.value))

const hasMore = computed(() => props.movements.allEvents.length > props.movements.monthEvents.length)

// o tipo de cada operação no selo da base: provento verde, compra azul, venda âmbar
const TOM_DO_TIPO: Record<CarteiraMovementVM['badge'], 'verde' | 'azul' | 'ambar'> = { Provento: 'verde', Compra: 'azul', Venda: 'ambar' }
</script>

<template>
  <section v-contexto-chat="{ id: 'carteira:movimentacoes', tipo: 'carteira', rotulo: 'Movimentações' }" v-revelar="{ alvo: 'filhos' }" class="cmv">
    <div v-if="porAtivo" class="hist">
      <div class="hist__cab">
        <h4>Histórico</h4>
        <select v-if="hasMore" v-model="expanded" aria-label="Período do histórico">
          <option :value="true">Últimos 12 meses</option>
          <option :value="false">{{ movements.monthLabel }}</option>
        </select>
        <span v-else>{{ periodLabel }}</span>
      </div>
      <div v-if="tipos.length > 2" class="doc-opcoes hist__tipos" role="group" aria-label="Filtrar as movimentações">
        <button v-for="tipo in tipos" :key="tipo" type="button" :aria-pressed="tab === tipo" @click="tab = tipo">{{ tipo }}</button>
      </div>
      <div v-if="rows.length > 1" class="hist__ordem">
        <span aria-live="polite">{{ countLabel }}</span>
        <select v-model="ordem" aria-label="Ordenar operações">
          <option value="recentes">Mais recentes</option>
          <option value="antigas">Mais antigas</option>
          <option value="valor">Maior valor</option>
        </select>
      </div>
      <ul v-if="rows.length" class="hist__lista">
        <li v-for="e in rows" :key="e.key" v-contexto-chat="{ id: 'carteira:mov:' + e.key, tipo: 'posicao', rotulo: e.badge + ' ' + e.ticker + ' ' + e.d + '/' + e.m }">
          <time :datetime="e.mes ? e.mes + '-' + e.d : undefined">{{ e.d }} {{ e.m.toLowerCase() }}</time>
          <span>{{ e.key.startsWith('open-') ? 'Compra agrupada' : e.badge }}<small v-if="seloDe(e)"> · {{ SELO[seloDe(e)!] }}</small></span>
          <b :class="{ entrada: e.valRaw > 0 }">{{ maskVal(e) }}</b>
          <small v-if="e.sub && e.sub !== 'Recebido'">{{ descricao(e) }}</small>
        </li>
      </ul>
      <p v-else role="status">Nenhuma operação neste filtro em {{ periodLabel.toLowerCase() }}.</p>
      <div v-if="rows.length > 1" class="hist__total">
        <span>{{ tab === 'Tudo' && tipos.length > 2 ? 'Entradas menos saídas' : 'Total' }}</span><b>{{ saldoMasked }}</b>
      </div>
    </div>
    <div v-else class="cmv__head">
      <h2 class="cmv__title">Movimentações</h2>
      <div class="doc-opcoes cmv__filtro" role="group" aria-label="Filtrar as movimentações">
        <button v-for="tipo in TABS" :key="tipo" type="button" :aria-pressed="tab === tipo" @click="tab = tipo">{{ tipo }}</button>
      </div>
      <div v-if="hasMore" class="cmv__periodo" role="group" aria-label="Período do extrato">
        <button type="button" :aria-pressed="!expanded" @click="expanded = false">{{ movements.monthLabel }}</button>
        <button type="button" :aria-pressed="expanded" @click="expanded = true">Últimos 12 meses</button>
      </div>
    </div>
    <div v-if="!porAtivo" class="cmv__resumo">
      <div class="cmv__sub" aria-live="polite">
        <template v-if="!hasMore">{{ periodLabel }} · </template>{{ saldoLabel }}
        <span class="cmv__saldo" :class="`cmv__saldo--${direcao(saldo)}`">{{ saldoMasked }}</span>
        · {{ countLabel }}
      </div>
      <select v-if="rows.length > 1" v-model="ordem" aria-label="Ordenar operações">
        <option value="recentes">Mais recentes</option>
        <option value="antigas">Mais antigas</option>
        <option value="valor">Maior valor</option>
      </select>
    </div>
    <div v-if="!porAtivo" class="cmv__list">
      <!-- o cabeçalho da tabela, em caixa alta espaçada (cada linha já se lê sozinha no leitor de tela) -->
      <p v-if="rows.length" class="cmv__cab" aria-hidden="true"><span>Data</span><span>Operação</span><span>Valor</span></p>
      <div v-for="e in rows" :key="e.key" v-contexto-chat="{ id: `carteira:mov:${e.key}`, tipo: 'posicao', rotulo: `${e.badge} ${e.ticker} ${e.d}/${e.m}` }" class="cmv__row">
        <span class="cmv__date-tile">
          <span class="cmv__date-d">{{ e.d }}</span>
          <span class="cmv__date-m">{{ e.m }}</span>
        </span>
        <NuAssetLogo :ticker="e.ticker" :letter="e.letter" :tile-bg="e.tileBg" :tile-fg="e.tileFg" :size="48" :radius="14" />
        <span class="cmv__main">
          <span class="cmv__ticker-row">
            <span class="cmv__ticker">{{ e.ticker }}</span>
            <NuSelo :tom="TOM_DO_TIPO[e.badge]" tamanho="p">{{ e.key.startsWith('open-') ? 'Compra agrupada' : e.badge }}</NuSelo>
            <!-- o selo do imposto da venda: contorno, com o ponto na cor do selo (não briga com o tipo) -->
            <NuSelo v-if="seloDe(e)" tom="contorno" tamanho="p" ponto class="cmv__selo" :class="`cmv__selo--${seloDe(e)}`">{{ SELO[seloDe(e)!] }}</NuSelo>
          </span>
          <span class="cmv__desc">{{ descricao(e) }}</span>
        </span>
        <span class="cmv__val" :class="{ 'cmv__val--pos': e.valRaw >= 0 }">{{ maskVal(e) }}</span>
      </div>
      <div v-if="!rows.length" class="cmv__empty">Nenhuma operação nesse filtro em {{ periodLabel.toLowerCase() }}.</div>
    </div>
  </section>
</template>

<style scoped>
.cmv__resumo { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 2px 10px; }
.cmv__resumo select { min-height: 40px; background: transparent; color: var(--nu-blue-text); font: 500 14px var(--nu-font); border: 0; cursor: pointer; }
.cmv {
  background: var(--nu-page);
  padding: var(--cvi-v, clamp(64px, 7vw, 100px)) var(--cvi-g, clamp(20px, 5.5vw, 80px));
}
/* o trilho do filtro sobre a página: um tom abaixo do creme, para o trilho não sumir */
.cmv__head .cmv__filtro { display: flex; flex-wrap: wrap; gap: 4px; background: var(--nu-hn-painel); border-radius: 12px; padding: 4px; }
.cmv__filtro button { border: 0; border-radius: 8px; background: transparent; color: var(--nu-hn-cinza); min-height: 44px; padding-inline: 14px; font: 500 15px var(--nu-font); cursor: pointer; }
.cmv__filtro button[aria-pressed=true] { background: var(--nu-hn-tinta); color: var(--nu-white); }
@container leitura (max-width: 335px) {
  .cmv .cmv__head .cmv__filtro { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); width: 100%; }
}
.cmv__head { display: flex; align-items: center; justify-content: space-between; gap: 6px 22px; flex-wrap: wrap; }
.cmv__periodo { display: flex; align-items: center; gap: 0 18px; flex-wrap: wrap; }
.cmv__periodo button { border: 0; padding: 0; background: none; color: var(--nu-hn-cinza); min-height: 44px; font: 500 15px/1.3 var(--nu-font); cursor: pointer; }
.cmv__periodo button[aria-pressed=true] { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: 7px; }
@media (hover:hover) { .cmv__periodo button:hover { color: var(--nu-blue-text); } }
.cmv__title {
  margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-h2);
  font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.02;
}
.cmv__sub { color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); margin-top: 14px; }
.cmv__saldo--up { color: var(--nu-green-text); font-weight: var(--nu-w-forte); }
.cmv__saldo--down { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
/* as operações num cartão quente, com fios de 1,5px */
.cmv__list { margin-top: 26px; padding: clamp(6px, 1vw, 12px) clamp(18px, 2.4vw, 28px); border-radius: var(--nu-r-card); background: var(--nu-band); box-shadow: var(--nu-shadow-quente); }
.cmv__cab { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 16px; margin: 0; padding: 14px 0 10px; color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; }
.cmv__cab span:first-child { text-align: center; }
/* "Operação" começa onde começa o código do ativo (depois do quadrado do logo) */
.cmv__cab span:nth-child(2) { padding-left: 64px; }
.cmv__cab span:last-child { text-align: right; }
.cmv__row { display: flex; align-items: center; gap: 16px; padding: 15px 10px; margin: 0 -10px; border-top: 1px solid var(--nu-line); border-radius: 0; transition: background var(--nu-dur-media) var(--nu-ease-cor); }
.cmv__row:hover { background: var(--nu-cream-2); }
.cmv__date-tile {
  width: 48px; height: 48px; flex-shrink: 0; border-radius: var(--nu-r-chip);
  background: var(--nu-cream-2); display: flex; flex-direction: column;
  align-items: center; justify-content: center;
}
.cmv__date-d { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); line-height: 1; }
.cmv__date-m { color: var(--nu-gray); font-size: 9px; font-weight: var(--nu-w-forte); letter-spacing: .5px; margin-top: 2px; }
.cmv__main { flex: 1; min-width: 0; overflow: hidden; }
.cmv__ticker-row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
.cmv__ticker { color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); white-space: nowrap; }
/* o ponto do selo do imposto na cor de cada estado (a variável do NuSelo) */
.cmv__selo--isento { --nsl-ponto: var(--nu-green); }
.cmv__selo--pago { --nsl-ponto: var(--nu-blue); }
.cmv__selo--a_conferir, .cmv__selo--custo_desconhecido { --nsl-ponto: var(--nu-amber); }
.cmv__desc {
  display: block; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); margin-top: 3px;
  white-space: normal; overflow-wrap: anywhere;
}
.cmv__val { color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); white-space: nowrap; font-variant-numeric: tabular-nums; flex-shrink: 0; }
.cmv__val--pos { color: var(--nu-green-text); }
.cmv__empty { color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); padding: 22px 0; }
/* A descrição usa toda a largura da operação, inclusive no painel ao lado do chat. */
@container leitura (max-width: 740px) {
  .cmv__cab { display: none; }
  .cmv__row { display: grid; grid-template-columns: 38px minmax(0,1fr) auto; grid-template-areas: 'd t v' 'd s s'; column-gap: 10px; row-gap: 5px; margin: 0; padding-inline: 0; }
  .cmv__cab + .cmv__row { border-top: 0; padding-top: 0; }
  .cmv__row:last-child { padding-bottom: 0; }
  .cmv__date-tile { grid-area: d; width: 38px; height: 44px; }
  .cmv__row > :nth-child(2) { display: none; }
  .cmv__main { display: contents; }
  .cmv__ticker-row { grid-area: t; gap: 4px 6px; }
  .cmv__ticker { font-size: 16px; white-space: normal; overflow-wrap: anywhere; }
  .cmv__desc { grid-area: s; margin-top: 0; font-size: 14px; }
  .cmv__val { grid-area: v; font-size: 16px; white-space: normal; text-align: right; overflow-wrap: anywhere; }
}
@container leitura (max-width: 330px) {
  .cmv__row { grid-template-columns: 38px minmax(0,1fr); grid-template-areas: 'd t' 'd v' 'd s'; }
  .cmv__val { text-align: left; }
  .cmv__periodo { column-gap: 12px; }
  .cmv__periodo button { font-size: 14px; }
}
@container leitura (min-width: 336px) and (max-width: 460px) {
  .cmv .cmv__head .cmv__filtro button { padding-inline: 8px; font-size: 14px; }
}
@container leitura (max-width: 740px) {
  .cmv .cmv__head .cmv__filtro { width: 100%; justify-content: space-between; }
  .cmv .cmv__head .cmv__filtro button { flex: 1; }
  .cmv__head { gap: 0; }
  .cmv__head + .cmv__sub { margin-top: 4px; }
}
.hist { font-size: clamp(14px,4cqi,15px); }
.hist__cab, .hist__ordem, .hist__total { display: flex; justify-content: space-between; align-items: center; gap: 0 8px; flex-wrap: wrap; color: var(--nu-hn-cinza); }
.hist h4 { margin: 0; font: 300 clamp(26px,5.3cqi,30px)/1.1 var(--nu-hn-serifa); color: var(--nu-hn-tinta); letter-spacing: -.03em; }
.hist select { background: transparent; min-height: 44px; max-width: 100%; padding: 0; border: 0; font: 500 14px var(--nu-font); color: var(--nu-blue-text); cursor: pointer; }
.cmv .hist .hist__tipos { margin-block: 10px 4px; width: 100%; flex-wrap: nowrap; }
.cmv .hist .hist__tipos button { flex: 1 0 auto; padding-inline: 4px; font-size: inherit; }
.hist__ordem { font-size: 14px; }
.hist__lista { list-style: none; margin: 0; padding: 0; }
.hist__lista li { display: grid; grid-template-columns: 3.6em minmax(0,1fr) auto; gap: 2px clamp(8px,3cqi,18px); align-items: baseline; padding: 11px 0; }
.hist__lista li:last-child { padding-bottom: 0; }
.hist time, .hist small, .hist p { font-size: .94em; color: var(--nu-hn-cinza); }
.hist li > small { grid-column: 2 / -1; overflow-wrap: anywhere; }
.hist b, .hist li > span { font-weight: 500; }
.hist li > span small { font-weight: 400; }
.hist b { color: var(--nu-hn-tinta); white-space: nowrap; }
.hist .entrada { color: var(--nu-green-text); }
.hist__total { padding-top: 20px; }
@container leitura (max-width: 335px) {
  .cmv .hist .hist__tipos button { padding-inline: 2px; font-size: 13px; }
  .cmv .hist .hist__tipos:has(:nth-child(4)) { display: grid; grid-template-columns: 1fr 1fr; }
  .hist__lista li { grid-template-columns: minmax(0,1fr) auto; }
  .hist time, .hist li > small { grid-column: 1 / -1; }
}
</style>
