<script setup lang="ts">
import type { LeituraDoGrafico } from '~/utils/ativoDirecoes'
import type { AcaoRange } from '~/types/acao'
import type { CarteiraRelatorio } from '~/types/carteiraRelatorio'
import { composicaoTxt } from '~/utils/relatorioCarteira'
import {
  inicioDoPeriodo, periodosDoDesempenho, rebase100, serieDesde, variacaoDoIndice, type PeriodoDesempenho,
} from '~/utils/rentabilidadeCarteira'

const props = defineProps<{ relatorio: CarteiraRelatorio | null; periodo: AcaoRange; opcoes: AcaoRange[]; temSaldo: boolean }>()
const emit = defineEmits<{ 'update:periodo': [AcaoRange]; trocar: [periodo?: AcaoRange] }>()
type Referencia = 'benchmark' | 'cdi' | 'ibov'
const nomes = { benchmark: 'Referência', cdi: 'CDI', ibov: 'Ibovespa' }
type Prazo = AcaoRange | PeriodoDesempenho
const prazos = {
  '1mo': { curto: '1M', nome: '1 mês' },
  '6mo': { curto: '6M', nome: '6 meses' },
  '12mo': { curto: '12M', nome: '12 meses' },
  '5y': { curto: '5A', nome: '5 anos' },
  tudo: { curto: 'Tudo', nome: 'Todo o histórico' },
}
const chave = ref<Referencia | null>(null)
const periodo = ref<PeriodoDesempenho>('tudo')
const rota = useRoute()
const composicao = computed(() => composicaoTxt(props.relatorio?.benchmark.composicao ?? []))

// A evolução do saldo inclui os aportes. Para comparar, as duas linhas usam
// o retorno do relatório, nos mesmos pregões, até a última data em comum.
const referencias = computed(() => {
  const s = props.relatorio?.series
  if (!s) return []
  return (['benchmark', 'cdi', 'ibov'] as const).flatMap(id => {
    if (!s[id]?.length || !s.carteira?.length) return []
    const porDia = new Map(s[id].map(p => [p.t.slice(0, 10), p.v]))
    const carteira = s.carteira.filter(p => Number.isFinite(p.v) && Number.isFinite(porDia.get(p.t.slice(0, 10))))
    if (carteira.length < 2) return []
    const outra = carteira.map(p => ({ t: p.t, v: porDia.get(p.t.slice(0, 10))! }))
    if (variacaoDoIndice(carteira) == null || variacaoDoIndice(outra) == null) return []
    const fim = new Date(carteira.at(-1)!.t.slice(0, 10) + 'T12:00:00Z')
    const opcoes = periodosDoDesempenho(carteira, fim)
      .filter(p => serieDesde(carteira, inicioDoPeriodo(p, carteira, fim)).length >= 2)
    if (!opcoes.length) opcoes.push('tudo')
    return [{ id, carteira, outra, fim, opcoes }]
  })
})
const selecionada = computed(() => referencias.value.find(r => r.id === chave.value) ?? (!props.temSaldo ? referencias.value[0] : null))
const curva = computed(() => {
  const r = selecionada.value
  if (!r) return null
  const prazo = r.opcoes.includes(periodo.value) ? periodo.value : r.opcoes.at(-1)!
  const desde = inicioDoPeriodo(prazo, r.carteira, r.fim)
  const carteira = rebase100(serieDesde(r.carteira, desde))
  const outra = rebase100(serieDesde(r.outra, desde))
  const retorno = variacaoDoIndice(carteira)
  const indice = variacaoDoIndice(outra)
  if (retorno == null || indice == null) return null
  const inicio = dataDoPonto(carteira[0]!.t)
  const fim = dataDoPonto(carteira.at(-1)!.t)
  const nome = nomes[r.id]
  const voce = pctAtivo(retorno)
  const referencia = pctAtivo(indice)
  const rotulo = 'Retorno sem aportes e retiradas de ' + inicio + ' a ' + fim
  const contexto = {
    id: 'carteira:desempenho', tipo: 'grafico', rotulo,
    texto: [rotulo, 'Carteira ' + voce, nome + ' ' + referencia, r.id === 'benchmark' ? composicao.value : ''].filter(Boolean).join('\n'),
  }
  return { prazo, carteira, outra, inicio, fim, nome, voce, referencia, contexto }
})

// Mantenha o seletor no mesmo lugar para o saldo e o retorno.
const opcoesVisiveis = computed(() => curva.value && selecionada.value ? selecionada.value.opcoes : props.opcoes)
function mudarPrazo(op: Prazo) {
  if (curva.value) {
    if (op !== '5y') periodo.value = op
  } else if (op !== 'tudo') emit('update:periodo', op)
}

const leitura = ref<LeituraDoGrafico | null>(null)
const { grafico } = useAssuntoCarteira()
watch(curva, () => { leitura.value = null })
watch([curva, leitura], ([serie, ponto], [anterior]) => {
  if (!serie || (!ponto && serie === anterior)) return
  const de = ponto?.de || serie.inicio
  const ate = ponto?.data || serie.fim
  const comparacao = ponto ? ponto.comparacao : serie.referencia
  grafico.value = {
    id: 'leitura:retorno', tipo: 'grafico', rota: '/carteira',
    rotulo: `Carteira × ${serie.nome} · ${ate}`,
    texto: [
      `Retorno sem aportes e retiradas, de ${de} a ${ate}.`,
      `Carteira: ${ponto?.var ?? serie.voce}.`,
      `${serie.nome}: ${comparacao ?? 'sem dado neste ponto'}.`,
      selecionada.value?.id === 'benchmark' ? composicao.value : '',
    ].join(' '),
  }
})
const aberto = ref(false)
const acima = ref(false)
const altura = ref(0)
function posicionar() {
  const caixa = botao.value?.getBoundingClientRect()
  const hero = botao.value?.closest('.cto')?.getBoundingClientRect()
  if (!caixa || !hero) return
  const antes = caixa.top - Math.max(hero.top, 0) - 10
  const depois = Math.min(hero.bottom, window.innerHeight) - caixa.bottom - 12
  acima.value = depois < 254 && antes > depois
  altura.value = Math.max(96, acima.value ? antes : depois)
}
const seletor = ref<HTMLElement>()
const botao = ref<HTMLButtonElement>()
const idMenu = useId()
function escolher(id: Referencia | null) {
  if (!curva.value) periodo.value = props.periodo === '5y' ? 'tudo' : props.periodo
  const prazo = curva.value?.prazo
  chave.value = id
  emit('trocar', id === null && prazo !== 'tudo' ? prazo : undefined)
  fechar()
}
function fechar() {
  aberto.value = false
  botao.value?.focus({ preventScroll: true })
}
function fora(e: Event) {
  if (!seletor.value?.contains(e.target as Node)) aberto.value = false
}
function navegar(passo: number) {
  aberto.value = true
  nextTick(() => {
    const itens = Array.from(seletor.value?.querySelectorAll<HTMLButtonElement>('.cmp__item') ?? [])
    const i = itens.findIndex(el => el === document.activeElement)
    itens[i < 0 ? (passo > 0 ? 0 : itens.length - 1) : (i + passo + itens.length) % itens.length]?.focus()
  })
}
watch(aberto, (v, _, limpar) => {
  if (!v) return
  posicionar()
  window.addEventListener('resize', posicionar)
  document.addEventListener('pointerdown', fora)
  document.addEventListener('focusin', fora)
  limpar(() => {
    window.removeEventListener('resize', posicionar)
    document.removeEventListener('pointerdown', fora)
    document.removeEventListener('focusin', fora)
  })
})
watch([() => rota.hash, referencias], ([hash, refs]) => {
  if (hash !== '#desempenho' || !refs.length) return
  chave.value = refs[0]!.id
  periodo.value = refs[0]!.opcoes.at(-1)!
  emit('trocar')
}, { immediate: true })
</script>

<template>
  <div class="cmp__cab" :class="{ 'cmp__cab--comparando': curva }">
    <div v-if="!curva" class="cmp__saldo"><slot name="saldo" /></div>
    <div class="cmp__leitura">
      <span v-if="curva" class="cmp__voce"><i />Você <b>{{ leitura?.var ?? curva.voce }}</b></span>
      <div v-if="referencias.length" ref="seletor" class="cmp__seletor" @keydown.esc.stop="fechar" @keydown.down.prevent="navegar(1)" @keydown.up.prevent="navegar(-1)">
        <button ref="botao" type="button" class="cmp__botao" :aria-expanded="aberto" :aria-controls="idMenu"
          :aria-label="curva ? 'Comparar com ' + curva.nome + ' ' + curva.referencia + '. Trocar referência' : 'Comparar rendimento'"
          @click="aberto = !aberto">
          <template v-if="curva"><i />{{ curva.nome }} <b>{{ leitura?.comparacao ?? curva.referencia }}</b></template>
          <template v-else>Comparar</template>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
        </button>
        <div v-if="aberto" :id="idMenu" class="cmp__menu" :class="{ 'cmp__menu--acima': acima }" :style="{ maxHeight: altura + 'px' }" role="group" aria-label="Comparar rendimento com">
          <button v-for="op in referencias" :key="op.id" type="button" class="cmp__item" :title="op.id === 'benchmark' ? relatorio?.benchmark.notas?.join(' ') : undefined" :aria-pressed="op.id === selecionada?.id" @click="escolher(op.id)">
            <span>{{ op.id === 'benchmark' ? 'Referência da carteira' : nomes[op.id] }}
              <small v-if="op.id === 'benchmark'">{{ composicao || relatorio?.benchmark.nome }}</small>
              <small v-else>{{ op.id === 'cdi' ? 'Renda fixa' : 'Bolsa brasileira' }}</small>
            </span>
            <svg v-if="op.id === selecionada?.id" width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="m3 10 5 5 9-10"/></svg>
          </button>
          <button v-if="curva && temSaldo" type="button" class="cmp__item cmp__voltar" @click="escolher(null)">Voltar ao patrimônio</button>
        </div>
      </div>
    </div>
    <div v-if="opcoesVisiveis.length > 1" class="cmp__periodos" role="group" :aria-label="curva ? 'Período do retorno' : 'Período do gráfico'">
      <button v-for="op in opcoesVisiveis" :key="op" type="button"
        :aria-pressed="op === (curva?.prazo ?? props.periodo)" :aria-label="prazos[op].nome"
        :title="prazos[op].nome" @click="mudarPrazo(op)">
        <span>{{ prazos[op].curto }}</span>
      </button>
    </div>
  </div>
  <template v-if="curva">
    <div v-contexto-chat="curva.contexto" class="cmp__grafico">
      <AtivoGrafico :key="curva.nome + curva.prazo" :ativo="curva.carteira" :ibov="curva.outra" ticker="Você"
        :atual="curva.voce" unidade="%" :comparacao="curva.nome" tom="luz" :rotulo="curva.contexto.rotulo" sem-marcas @leitura="leitura = $event" />
    </div>
    <div class="cmp__datas"><span>{{ leitura?.de ?? curva.inicio }}</span><span>Sem aportes e retiradas</span><span>{{ leitura?.data ?? curva.fim }}</span></div>
  </template>
  <slot v-else-if="temSaldo" name="grafico" />
  <p v-else class="cmp__vazio">Ainda não há histórico para comparar.</p>
</template>

<style scoped>
.cmp__cab, .cmp__leitura, .cmp__periodos, .cmp__botao, .cmp__voce, .cmp__item, .cmp__datas { display: flex; align-items: center; }
.cmp__cab { position: relative; z-index: 2; justify-content: flex-end; gap: 0 12px; flex-wrap: wrap; font: 400 14px/1.35 var(--nu-font); color: var(--nu-hn-claro-70); }
.cmp__saldo, .cmp__cab--comparando .cmp__leitura { margin-right: auto; }
.cmp__leitura { gap: 16px; font-variant-numeric: tabular-nums; max-width: 100%; flex-wrap: wrap; justify-content: center; }
.cmp__seletor { position: relative; }
.cmp__cab button { font: inherit; color: inherit; background: transparent; cursor: pointer; border: 0; padding: 0 12px; min-height: 44px; font-weight: 500; border-radius: 8px; }
.cmp__cab button:focus-visible { outline: 2px solid var(--nu-blue-soft); outline-offset: 2px; }
.cmp__cab .cmp__botao { padding: 0 10px; color: var(--nu-white); }
.cmp__botao, .cmp__voce { gap: 6px; white-space: nowrap; }
.cmp__botao[aria-expanded=true] svg { transform: rotate(180deg); }
.cmp__voce i, .cmp__botao i { width: 14px; height: 2px; border-radius: 2px; background: var(--nu-blue-soft); }
.cmp__botao i { background: repeating-linear-gradient(90deg,var(--nu-hn-claro-70) 0 3px, transparent 3px 5px); }
.cmp__leitura b { color: var(--nu-white); font-weight: 550; }
.cmp__cab .cmp__botao:hover, .cmp__botao[aria-expanded=true] { background: var(--nu-white-18); }
.cmp__periodos button { min-width: 44px; padding: 0 2px; font-size: 13px; }
.cmp__periodos span { display: grid; place-items: center; min-width: 40px; height: 30px; padding-inline: 6px; border-radius: 8px; }
@media (hover: hover) and (pointer: fine) {
  .cmp__periodos button:hover span { background: var(--nu-hn-claro-08); }
}
.cmp__periodos button[aria-pressed=true] span { background: var(--nu-white); color: var(--nu-hn-tinta); }
.cmp__menu {
  position: absolute; left: 0; top: calc(100% + 6px); padding: 6px; width: min(310px, 100cqi - 32px);
  background: var(--nu-hn-papel); color: var(--nu-hn-tinta); border-radius: 14px; box-shadow: 0 8px 28px var(--nu-ink-14);
  overflow: auto; overscroll-behavior: contain;
}
@container doc (width > 700px) {
  .cmp__cab:not(.cmp__cab--comparando) .cmp__menu { left: auto; right: 0; }
}
.cmp__menu--acima { top: auto; bottom: calc(100% + 6px); }
.cmp__menu .cmp__item { text-align: left; justify-content: space-between; width: 100%; padding-block: 9px; gap: 8px; font-size: 15px; }
.cmp__item svg { flex: none; }
.cmp__item small { display: block; margin-top: 2px; font-weight: 400; font-size: 13px; color: var(--nu-hn-cinza); }
.cmp__menu .cmp__item:hover, .cmp__item[aria-pressed=true] { background: var(--nu-hn-painel); }
.cmp__menu .cmp__voltar, .cmp__item[aria-pressed=true] { color: var(--nu-blue-text); }
.cmp__grafico { position: relative; flex: 1; min-height: 150px; margin-top: 16px; --agr-esq: 9px; --agr-dir: 9px; }
.cmp__grafico :deep(.agr) { position: absolute; inset: 0; }
.cmp__grafico :deep(.agr__dica) { display: none; }
.cmp__grafico :deep(.agr__ibov) { stroke: var(--nu-hn-claro-70); stroke-width: 1.6; }
.cmp__grafico :deep(.agr__fim) { background: var(--nu-white); width: 7px; height: 7px; }
.cmp__datas { justify-content: space-between; gap: 6px; font: 400 12px/1.5 var(--nu-font); color: var(--nu-hn-claro-70); padding-bottom: 12px; }
.cmp__vazio { margin: auto; color: var(--nu-hn-claro-70); }
@container doc (max-width: 700px) {
  .cmp__cab { gap: 0 4px; font-size: 13px; }
  .cmp__cab--comparando { justify-content: center; }
  .cmp__cab--comparando .cmp__leitura { margin-right: 0; }
  .cmp__seletor { position: static; }
  .cmp__menu { inset-inline: 0; margin-inline: auto; top: 48px; }
  .cmp__menu--acima { top: auto; bottom: calc(100% + 4px); }
  .cmp__leitura { gap: 10px; }
  .cmp__cab .cmp__botao { padding-inline: 6px; }
  .cmp__grafico { min-height: 120px; }
}
@container doc (max-width: 540px) {
  .cmp__saldo { display: none; }
  .cmp__cab:not(.cmp__cab--comparando) { justify-content: space-between; }
  .cmp__cab:not(.cmp__cab--comparando) .cmp__botao { padding-left: 0; }
  .cmp__leitura:empty, .cmp__cab:has(.cmp__leitura:empty):not(:has(.cmp__periodos)) { display: none; }
}
@container doc (max-width: 345px) {
  .cmp__leitura { gap: 5px; font-size: 12px; }
  .cmp__cab .cmp__botao { padding-inline: 5px; }
  .cmp__voce, .cmp__botao { gap: 4px; }
  .cmp__datas { font-size: 11px; }
}
@media (max-height: 775px) {
  .cmp__menu .cmp__item { padding-block: 4px; }
  .cmp__item small { font-size: 12px; line-height: 1.25; }
  .cmp__grafico { min-height: 85px; margin-top: 8px; }
  .cmp__datas { padding-bottom: 6px; }
}
@media (max-height: 620px) and (max-width: 760px) {
  /* A legenda da referência quebra a linha. Preserve os alvos e a fila de contas. */
  .cmp__grafico { min-height: 54px; margin-top: 0; }
  .cmp__datas { padding-bottom: 2px; }
}
@media (prefers-reduced-motion: no-preference) {
  .cmp__botao svg { transition: transform .2s; }
  .cmp__periodos span { transition: background-color .2s, color .2s; }
  .cmp__menu, .cmp__grafico :deep(.agr) { animation: nu-fade .24s var(--nu-ease-saida) both; }
}
</style>
