<script setup lang="ts">
import type { PrecoTetoInputs } from '~/utils/preco-teto'

const props = defineProps<{ dados: PrecoTetoInputs; ticker: string; simulado: boolean }>()
const aberto = ref('')
async function alternar(slug: string) {
  aberto.value = aberto.value === slug ? '' : slug
  if (!aberto.value) return
  await nextTick()
  if (aberto.value !== slug) return
  const detalhe = document.getElementById(uid + slug)
  if (detalhe && detalhe.getBoundingClientRect().bottom > window.innerHeight - 86) {
    detalhe.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
}
const uid = useId()
watch(() => props.ticker, () => { aberto.value = '' })

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6 })
const n = numero.format
const metodos = computed(() => {
  const { price, lpa, vpa, dividend, sectorPL } = props.dados
  const r = computeAll(props.dados)
  if (!r) return []
  return [
    { nome: 'Graham', res: r.graham, slug: 'graham',
      descricao: 'Combina o lucro e o patrimônio por ação.',
      conta: `√(22,5 × ${n(lpa)} × ${n(vpa)})`,
      falta: 'Requer lucro e valor patrimonial positivos por ação.' },
    { nome: 'Bazin', res: r.bazin, slug: 'bazin',
      descricao: 'Usa os proventos dos últimos 12 meses e uma renda anual de referência de 6%.',
      conta: `${n(dividend)} ÷ 0,06`, falta: 'Requer proventos de renda nos últimos 12 meses.' },
    { nome: 'P/L setorial', res: r.plSector, slug: 'pl-setorial',
      descricao: 'Multiplica o lucro por ação pela relação média entre preço e lucro do setor.',
      conta: `${n(lpa)} × ${n(sectorPL)}`,
      falta: lpa > 0 ? 'Falta a média de preço sobre lucro do setor.' : 'Requer lucro positivo por ação.' },
    { nome: 'Patrimônio', res: r.bookValue, slug: 'valor-patrimonial',
      descricao: 'Usa uma vez e meia o valor patrimonial por ação ou cota.',
      conta: `${n(vpa)} × 1,5`, falta: 'Requer valor patrimonial positivo por ação ou cota.' },
  ].map(m => ({
    ...m, valor: m.res.fairPrice, margem: m.res.margin.toLocaleString('pt-BR', { style: 'percent', minimumFractionDigits: 1 }),
    distancia: m.res.fairPrice - price,
  }))
})

// Uma escala linear para as quatro linhas, com espaço para a legenda da cotação.
const escala = computed(() => {
  const distancias = metodos.value.filter(m => m.valor > 0).map(m => m.distancia)
  const faixa = Math.max(...distancias, 0) - Math.min(...distancias, 0) || 1
  const min = Math.min(...distancias, -faixa * .35)
  const max = Math.max(...distancias, faixa * .35)
  return (delta: number) => 4 + 92 * (delta - min) / (max - min) + '%'
})
</script>

<template>
  <div class="ctc" :style="{ '--cotacao': escala(0) }" @keydown.esc="aberto = ''">
    <div class="ctc__cab" aria-hidden="true">
      <span>Método</span>
      <span class="ctc__eixo"><span>{{ simulado ? 'Preço' : 'Cotação' }}</span></span>
      <span>Teto</span>
    </div>
    <template v-for="m in metodos" :key="m.slug">
      <button class="ctc__linha" type="button" :aria-expanded="aberto === m.slug"
        :aria-controls="uid + m.slug" @click="alternar(m.slug)">
        <span>{{ m.nome }}</span>
        <span class="ctc__trilho" aria-hidden="true">
          <span v-if="m.valor > 0" class="ctc__ponto" :style="{ '--teto': escala(m.distancia) }" />
        </span>
        <strong :class="{ 'ctc__sem': !m.valor }">{{ m.valor > 0 ? brl.format(m.valor) : 'Sem dados' }}</strong>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
      </button>
      <div v-show="aberto === m.slug" :id="uid + m.slug" class="ctc__conta">
        <p>{{ m.valor > 0 ? m.descricao : m.falta }}</p>
        <template v-if="m.valor > 0">
          <p class="ctc__formula">{{ m.conta }} ≈ {{ brl.format(m.valor) }}</p>
          <p>Margem de {{ m.margem }} sobre {{ simulado ? 'o preço usado' : 'a cotação' }}.</p>
        </template>
        <NuxtLink :to="linkSimulacao('/calculadora/preco-teto/' + m.slug, { ...dados })">Entender o método <span aria-hidden="true">→</span></NuxtLink>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ctc {
  display: grid; grid-template-columns: auto minmax(0,1fr) auto 16px;
  font-variant-numeric: tabular-nums; font-size: clamp(14px,1.25vw,18px);
  column-gap: clamp(8px,1vw,16px); min-width: 0;
}
.ctc__cab, .ctc__linha {
  grid-column: 1/-1; display: grid; grid-template-columns: subgrid; align-items: center;
}
.ctc__cab { font-size: 13px; color: #c0cae4; height: 34px; }
.ctc__cab > :last-child, .ctc strong { text-align: right; }
.ctc__linha {
  background: none; border: 0; padding: 0; color: #f5f7ff; cursor: pointer;
  text-align: left; font: inherit; font-variant-numeric: tabular-nums;
  border-radius: 8px; min-height: clamp(48px,4.7vw,68px); scroll-margin-block: 90px; position: relative;
}
.ctc__linha::before { content: ''; position: absolute; inset: 2px -10px; border-radius: 9px; }
.ctc__linha[aria-expanded=true]::before { background: #acbeff1a; }
.ctc__linha svg { width: 15px; fill: none; stroke: #c3ceed; stroke-width: 1.45; stroke-linecap: round; stroke-linejoin: round; }
.ctc__linha[aria-expanded=true] svg { transform: rotate(180deg); }
.ctc__trilho, .ctc__eixo { position: relative; height: 100%; }
.ctc__trilho { background: linear-gradient(#cad8ff35,#cad8ff35) center / 100% 1px no-repeat; }
.ctc__trilho::before { content: ''; position: absolute; left: var(--cotacao); inset-block: 0; border-left: 1px dashed #d6e2ff9c; }
.ctc__eixo span { position: absolute; top: 50%; left: var(--cotacao); transform: translate(-50%,-50%); }
.ctc__eixo::after {
  content: ''; position: absolute; left: var(--cotacao); bottom: -3px; width: 6px; height: 6px;
  border-radius: 50%; background: #fff; transform: translateX(-42%);
}
.ctc__ponto::before, .ctc__ponto::after { content: ''; position: absolute; top: 50%; transform: translateY(-50%); }
.ctc__ponto::before {
  left: min(var(--cotacao),var(--teto)); right: calc(100% - max(var(--cotacao),var(--teto)));
  height: 3px; background: #a1bcff; border-radius: 2px;
}
.ctc__ponto::after {
  left: var(--teto); width: 9px; height: 9px; transform: translate(-50%,-50%);
  box-shadow: 0 0 0 5px #9db3ff32, 0 0 13px #85a8ffa6; border-radius: 50%; background: #e0eaff;
}
.ctc strong { font-weight: 550; white-space: nowrap; }
.ctc .ctc__sem { font-size: .86em; color: #cad4ef; font-weight: 400; }
.ctc__conta { grid-column: 1/-1; padding: 12px 0 8px; font: 400 15px/1.45 var(--nu-font); color: #d6def3; }
.ctc__conta p { margin: 0 0 6px; }
.ctc__formula { color: white; font-weight: 550; overflow-wrap: anywhere; }
.ctc__conta a { display: inline-flex; align-items: center; min-height: 44px; gap: 8px; color: #fff; font-weight: 550; }
.ctc :focus-visible { outline: 2px solid white; outline-offset: 3px; }
@media (hover:hover) {
  .ctc__linha:hover::before { background: #dce6ff14; }
  .ctc__linha:hover .ctc__ponto::after { box-shadow: 0 0 0 7px #9db3ff44, 0 0 18px #85a8ff; }
}
@media (prefers-reduced-motion:no-preference) {
  .ctc__linha::before, .ctc__ponto::after, .ctc__linha svg { transition: background .16s, box-shadow .16s, transform .17s; }
}
@media (max-width: 540px) {
  .ctc { font-size: 14px; column-gap: 8px; grid-template-columns: auto minmax(0,1fr) auto 14px; }
  .ctc__cab { height: 30px; font-size: 12px; }
  .ctc__linha { min-height: 45px; }
  .ctc__eixo span { left: clamp(22px,var(--cotacao),100% - 22px); }
}
@media (max-width: 359px) { .ctc { column-gap: 6px; font-size: 13px; } }
</style>
