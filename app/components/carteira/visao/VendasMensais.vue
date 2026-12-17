<script setup lang="ts">
import type { MesHistorico } from '~/types/carteiraVisao'
import { SELO, mesCurto, mesEAno, vendasNaBolsa } from '~/utils/impostoVisao'
import { brl2 } from '~/utils/carteiraVisao'

const props = defineProps<{ meses: MesHistorico[]; selecionado: MesHistorico; detalhe?: boolean }>()
const emit = defineEmits<{ escolher: [mes: string] }>()
const { mask } = useHiddenValues()
const apontado = ref<MesHistorico>()
const leitura = computed(() => apontado.value ?? props.selecionado)
const colunas = computed(() => {
  const vendas = props.meses.map(m => vendasNaBolsa(m))
  const max = Math.max(.01, ...vendas)
  return props.meses.map((m, i) => ({ m, altura: vendas[i]! / max * 100 }))
})
const valor = (m: MesHistorico) => mask(brl2(vendasNaBolsa(m)))
const rotulo = (m: MesHistorico) => [mesEAno(m.mes), valor(m) + ' em vendas na bolsa', SELO[m.selo],
  m.operacoes.length ? 'Ver operações' : 'Sem operações'].join(', ')
</script>

<template>
  <figure class="vme">
    <figcaption>
      <span>Vendas na bolsa</span>
      <b>{{ valor(leitura) }}</b>
    </figcaption>
    <div class="vme__serie" role="group" aria-label="Operações por mês" @pointerleave="apontado = undefined">
      <button v-for="{m, altura} in colunas" :key="m.mes" type="button"
        :class="{ atual: leitura.mes === m.mes }" :aria-label="rotulo(m)"
        :aria-haspopup="detalhe ? undefined : 'dialog'" :aria-pressed="detalhe ? selecionado.mes === m.mes : undefined"
        @pointerenter="(!detalhe && $event.pointerType === 'mouse') && (apontado = m)"
        @focus="!detalhe && (apontado = m)" @blur="apontado = undefined" @click="apontado = undefined; emit('escolher', m.mes)">
        <span><i :class="{ vazio: !altura }" :style="{ height: altura + '%' }" /></span>
        {{ mesCurto(m.mes) }}
      </button>
    </div>
    <p>{{ mesEAno(leitura.mes) }} · <b>{{ SELO[leitura.selo] }}</b></p>
  </figure>
</template>

<style scoped>
.vme { container: vendas / inline-size; margin: 0; min-width: 0; font-variant-numeric: tabular-nums; color: var(--nu-hn-cinza); }
.vme figcaption { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 3px 8px; }
.vme b { font-weight: 550; color: var(--nu-hn-tinta); }
.vme p { margin: 12px 0 0; font-size: 14px; }
.vme p::first-letter { text-transform: uppercase; }
.vme__serie { display: grid; grid-template-columns: repeat(12,minmax(0,1fr)); margin: 13px -4px 0; }
.vme button { display: grid; grid-template-rows: clamp(76px,18cqi,106px) auto; gap: 6px; min-width: 0; padding: 4px 0; border: 0; background: none; color: inherit; font: 400 14px/1.4 var(--nu-font); cursor: pointer; border-radius: 6px; }
.vme button span { display: flex; align-items: end; justify-content: center; }
.vme i { display: block; width: clamp(13px,5.5cqi,29px); min-height: 4px; border-radius: 3px; background: var(--nu-hn-cinza); mask: repeating-linear-gradient(90deg,#000 0 5px,transparent 5px 8px); transform-origin: bottom; }
.vme i.vazio { background: var(--nu-hn-fio-2); min-height: 2px; }
.vme .atual, .vme [aria-pressed=true] { color: var(--nu-blue-text); font-weight: 550; }
.vme .atual i { background: var(--nu-blue); }
.vme [aria-pressed=true] { background: var(--nu-blue-bg); }
@container vendas (max-width: 479px) {
  .vme__serie { grid-template-columns: repeat(6,minmax(0,1fr)); row-gap: 6px; margin-top: 8px; }
  .vme button { grid-template-rows: 44px auto; gap: 3px; font-size: 13px; }
  .vme i { width: 21px; }
  .vme p { margin-top: 8px; font-size: 13px; }
}
@media (prefers-reduced-motion: no-preference) {
  .vme i { animation: crescer .5s var(--nu-ease-saida); transition: background-color .18s; }
}
@keyframes crescer { from { transform: scaleY(0); } }
</style>
