<script setup lang="ts">
import { indicadoresPorPilar, valorDoIndicador } from '~/utils/relatorioCarteira'
import type { IndicadorRelatorio } from '~/types/carteiraRelatorio'

const props = defineProps<{ mock?: boolean }>()
// A nota e o comparador do hero compartilham uma única consulta.
const { estado, relatorio, carregar } = useCarteiraRelatorio({ mock: props.mock })
const { mask, hidden } = useHiddenValues()
const r = computed(() => estado.value === 'pronto' ? relatorio.value : null)
const nota = computed(() => r.value?.nota == null ? null : Math.round(r.value.nota))
const grupos = computed(() => r.value ? indicadoresPorPilar(r.value) : [])
const itens = computed(() => grupos.value.flatMap(g => g.indicadores))
const ativo = ref('')
const indicador = computed(() => itens.value.find(i => i.chave === ativo.value) ?? itens.value[0])
const periodo = computed(() => {
  const p = r.value?.periodo
  return p?.inicio && p.fim ? dataDoPonto(p.inicio) + ' a ' + dataDoPonto(p.fim) : ''
})
function valor(i: IndicadorRelatorio, v: number | null) {
  const texto = valorDoIndicador(v, i.unidade)
  return i.unidade === 'R$' && v != null ? mask(texto) : texto
}
function proteger(texto: string) {
  return hidden.value ? texto.replace(/R\$\s?[\d.,]+/g, 'R$ ••••') : texto
}
function resumo(i: IndicadorRelatorio) {
  return [valor(i, i.valor), i.nota != null ? 'Nota ' + i.nota : 'Sem nota',
    i.bench != null ? 'Referência ' + valor(i, i.bench) : ''].filter(Boolean).join(' · ')
}

const rota = useRoute()
const raiz = ref<HTMLElement>()
const botao = ref<HTMLButtonElement>()
const aberto = ref(false)
const fixo = ref(false)
const metodo = ref(false)
const painel = useId()
const altura = ref<number>()
const notas = computed(() => grupos.value.map(({ pilar }) => pilar.nome + ' ' + (pilar.nota ?? 'sem nota')).join(', '))
let espera: ReturnType<typeof setTimeout> | undefined
function abrir() {
  clearTimeout(espera)
  fixo.value = true
  aberto.value = true
}
function fechar() {
  clearTimeout(espera)
  aberto.value = fixo.value = metodo.value = false
}
function voltar() {
  botao.value?.focus({ preventScroll: true })
  fechar()
}
function apontar(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || aberto.value) return
  espera = setTimeout(() => { aberto.value = true }, 180)
}
function sair() {
  clearTimeout(espera)
  if (!fixo.value && !raiz.value?.contains(document.activeElement)) fechar()
}
function fora(e: Event) {
  if (!raiz.value?.contains(e.target as Node)) fechar()
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (raiz.value?.contains(document.activeElement)) voltar()
    else fechar()
  }
}
watch(aberto, (mostrar, _, limpar) => {
  if (!mostrar) return
  // O hero recorta o gráfico nas bordas. Reserve espaço também para as contas.
  const hero = botao.value?.closest('.cto')
  const tamanho = new ResizeObserver(() => {
    if (hero && botao.value) altura.value = hero.getBoundingClientRect().bottom - botao.value.getBoundingClientRect().bottom - 14
  })
  if (hero) tamanho.observe(hero)
  document.addEventListener('pointerdown', fora)
  document.addEventListener('focusin', fora)
  document.addEventListener('keydown', tecla)
  limpar(() => {
    tamanho.disconnect()
    document.removeEventListener('pointerdown', fora)
    document.removeEventListener('focusin', fora)
    document.removeEventListener('keydown', tecla)
  })
})
onMounted(() => {
  void carregar()
  if (rota.hash === '#relatorio') abrir()
})
watch(() => rota.hash, hash => hash === '#relatorio' ? abrir() : fechar())
onBeforeUnmount(() => clearTimeout(espera))

function ler(e: PointerEvent) {
  const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-indicador]')
  if (alvo?.dataset.indicador) {
    ativo.value = alvo.dataset.indicador
    metodo.value = false
  }
}
function mover(passo: number) {
  const k = itens.value.findIndex(i => i.chave === indicador.value?.chave)
  ativo.value = itens.value[Math.max(0, Math.min(itens.value.length - 1, k + passo))]?.chave ?? ''
}
</script>

<template>
  <div ref="raiz" class="vnt" data-clarity-mask="true" @pointerenter="apontar" @pointerleave="sair">
    <button id="relatorio" ref="botao" type="button" class="vnt__botao" :aria-expanded="aberto"
      :aria-controls="aberto ? painel : undefined" :aria-label="nota == null ? 'Nota da carteira' : 'Nota da carteira, ' + nota + ' de 100'"
      @focus="aberto = true" @click="fixo ? fechar() : abrir()">
      <span>Nota</span>
      <span class="vnt__anel">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="18" />
          <circle v-if="nota != null" cx="20" cy="20" r="18" pathLength="100" :stroke-dasharray="nota + ' 100'" />
        </svg>
        {{ nota ?? '–' }}
      </span>
    </button>
    <div v-if="aberto" class="vnt__caixa">
      <section :id="painel" class="vnt__painel" :style="{ '--disponivel': altura ? altura + 'px' : undefined }" aria-label="Nota da carteira" :aria-busy="estado === 'carregando'">
        <header>
          <h2>Nota da carteira</h2>
          <button type="button" class="vnt__fechar" aria-label="Fechar nota" @click="voltar">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16"/></svg>
          </button>
        </header>
        <p v-if="estado === 'erro'" role="status">Não foi possível carregar a nota. <button type="button" @click="carregar">Tentar de novo</button></p>
        <template v-else-if="r">
          <p v-if="nota != null" class="vnt__meta"><b>{{ nota }} de 100</b><template v-if="periodo"> · {{ periodo }}</template></p>
          <p v-else>Ainda não há histórico suficiente para calcular a nota.</p>
          <div v-if="indicador" class="vnt__grupos" @pointerdown="ler" @pointermove="ler"
            role="slider" tabindex="0" aria-label="Indicadores da carteira" :aria-description="notas" :aria-valuemin="1" :aria-valuemax="itens.length"
            :aria-valuenow="itens.indexOf(indicador) + 1" :aria-valuetext="indicador.nome + ' · ' + resumo(indicador)"
            @keydown.right.prevent="mover(1)" @keydown.up.prevent="mover(1)" @keydown.left.prevent="mover(-1)" @keydown.down.prevent="mover(-1)"
            @keydown.home.prevent="mover(-itens.length)" @keydown.end.prevent="mover(itens.length)">
            <div v-for="g in grupos" :key="g.pilar.chave" class="vnt__grupo" :class="{ 'vnt__grupo--ativo': indicador.pilar === g.pilar.chave }">
              <span>{{ g.pilar.nome }}</span>
              <div class="vnt__barras">
                <span v-for="i in g.indicadores" :key="i.chave" :data-indicador="i.chave" :class="{ atual: indicador.chave === i.chave }">
                  <i v-if="i.nota != null" :style="{ height: i.nota + '%' }" />
                </span>
              </div>
              <b>{{ g.pilar.nota ?? '–' }}</b>
            </div>
          </div>
          <div v-if="indicador" class="vnt__detalhe">
            <b tabindex="0" @pointerenter="metodo = true" @pointerleave="metodo = false" @focus="metodo = true" @blur="metodo = false">{{ indicador.nome }}</b>
            <p>{{ resumo(indicador) }}</p>
            <p>{{ proteger(metodo ? indicador.comoCalculei : indicador.descricao) }}</p>
          </div>
          <p v-if="nota != null" class="vnt__base">A nota é a mediana dos critérios avaliados.</p>
          <p v-if="r.periodo.historicoCurto" class="vnt__base">Com menos de 12 meses, as taxas ao ano ficam sem nota.</p>
        </template>
        <p v-else role="status">Calculando a nota…</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.vnt { margin-right: 8px; font: 400 14px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.vnt button { border: 0; background: none; cursor: pointer; padding: 0; font: inherit; color: var(--nu-blue-text); min-height: 44px; }
.vnt .vnt__botao { display: flex; align-items: center; gap: 9px; color: var(--nu-hn-claro-86); border-radius: 24px; }
.vnt__anel { position: relative; width: 38px; height: 38px; display: grid; place-items: center; font-weight: 550; color: var(--nu-white); }
.vnt__anel svg { position: absolute; inset: 0; transform: rotate(-90deg); fill: none; stroke-width: 3px; stroke: var(--nu-white-18); }
.vnt__anel circle + circle { stroke: var(--nu-white); stroke-linecap: round; }
.vnt__botao:hover .vnt__anel, .vnt__botao[aria-expanded=true] .vnt__anel { border-radius: 50%; background: var(--nu-hn-claro-08); }
.vnt :focus-visible { outline: 2px solid var(--nu-blue-soft); outline-offset: 3px; }
.vnt__caixa { position: absolute; z-index: 9; right: 0; top: 100%; width: min(392px, 100cqi - 28px); padding-top: 8px; }
.vnt__painel {
  color: var(--nu-hn-cinza); background: var(--nu-hn-papel); text-align: left;
  border-radius: 16px; padding: 16px 22px 20px; box-shadow: 0 10px 32px var(--nu-ink-14);
  box-sizing: border-box; max-height: min(var(--disponivel, 530px), max(170px, 100svh - 228px)); overflow: auto; overscroll-behavior: contain;
}
.vnt__painel header { display: flex; align-items: center; justify-content: space-between; }
.vnt__painel h2 { color: var(--nu-hn-tinta); font: 300 28px/1.1 var(--nu-hn-serifa); letter-spacing: -.035em; margin: 0; }
.vnt__painel .vnt__fechar { display: grid; place-items: center; width: 44px; color: var(--nu-hn-tinta); margin: -5px -10px -5px 0; border-radius: 50%; }
.vnt__fechar:hover { background: var(--nu-hn-painel); }
.vnt__painel p { margin: 0; }
.vnt__painel b { color: var(--nu-hn-tinta); font-weight: 550; }
.vnt__painel .vnt__meta { margin: 4px 0 14px; }
.vnt__grupos { border-radius: 6px; touch-action: pan-y; }
.vnt__grupo { display: grid; grid-template-columns: 104px 1fr 28px; gap: 10px; align-items: center; min-height: 44px; }
.vnt__grupo b { text-align: right; }
.vnt__barras { display: flex; height: 44px; cursor: crosshair; }
.vnt__barras span { display: flex; flex: 1; align-items: end; position: relative; padding-block: 7px; justify-content: center; }
.vnt__barras span::before, .vnt__barras i { width: calc(100% - 5px); border-radius: 3px; }
.vnt__barras span::before { content: ''; position: absolute; inset-block: 7px; background: var(--nu-hn-fio); }
.vnt__barras i { position: relative; min-height: 2px; background: var(--nu-alloc-fii); }
.vnt__barras span:hover::before { background: var(--nu-hn-painel-2); }
.vnt__barras .atual i { background: var(--nu-blue); }
.vnt__barras .atual:empty { box-shadow: inset 0 -2px var(--nu-hn-cinza); }
.vnt__grupo--ativo > span { color: var(--nu-blue-text); }
.vnt__detalhe { padding-top: 16px; }
.vnt__detalhe b { text-decoration: underline dotted var(--nu-hn-cinza); text-underline-offset: 4px; cursor: help; }
.vnt__detalhe p { margin-top: 5px; }
.vnt__painel .vnt__base { margin-top: 14px; font-size: 13px; }
@container doc (max-width: 450px) {
  .vnt { font-size: 13px; margin-right: 5px; }
  .vnt .vnt__botao { gap: 6px; }
  .vnt__anel { width: 35px; height: 35px; }
  .vnt__painel { padding: 12px 16px 16px; }
  .vnt__grupo { grid-template-columns: 90px 1fr 24px; gap: 6px; }
}
@media (max-height: 680px) {
  .vnt__painel { padding-block: 10px; }
  .vnt__grupo { min-height: 32px; }
  .vnt__barras { height: 32px; }
  .vnt__barras span { padding-block: 4px; }
  .vnt__barras span::before { inset-block: 4px; }
  .vnt__painel .vnt__meta { margin: 0 0 6px; }
  .vnt__detalhe { padding-top: 6px; }
  .vnt__barras span::before, .vnt__barras i { width: calc(100% - 3px); }
  .vnt__painel .vnt__base { margin-top: 8px; font-size: 12px; }
}
@media (prefers-reduced-motion: no-preference) {
  .vnt__painel { animation: nu-fade .18s var(--nu-ease-saida) both; }
  .vnt__anel circle + circle { transition: stroke-dasharray .45s var(--nu-ease-saida); }
}
</style>
