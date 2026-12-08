<script setup lang="ts">
// PROTÓTIPO /simulacao — faixas anuais p10–p90 (a alternativa HONESTA ao
// heatmap mensal simulado): cada ano é um range vertical com a mediana
// marcada. Percentis por ano são estatística real do cone; mês a mês seria
// ruído com cara de dado.
import type { SimAnnual } from './simMock'
import { fmtBRL } from './simMock'

const props = defineProps<{ annual: SimAnnual[]; active: boolean }>()
const domain = computed(() => {
  const lo = Math.min(...props.annual.map((a) => a.p10))
  const hi = Math.max(...props.annual.map((a) => a.p90))
  return { lo: lo * 0.96, hi: hi * 1.04 }
})
function pct(v: number): number {
  const { lo, hi } = domain.value
  return ((v - lo) / (hi - lo)) * 100
}
const fmt = fmtBRL
</script>

<template>
  <div v-contexto-chat="{ id: 'sim:faixas', tipo: 'grafico', rotulo: 'Faixas ano a ano' }" class="sab nu-cartao-b">
    <div class="sab__grid">
      <div
        v-for="(a, i) in annual" :key="a.year"
        class="sab__col" :class="{ 'sab__col--in': active }" :style="{ transitionDelay: `${i * 55}ms` }"
      >
        <div class="sab__range" :title="`${a.year}: ${fmt(a.p10)} a ${fmt(a.p90)}`">
          <div
            class="sab__band"
            :style="{ bottom: `${pct(a.p10)}%`, height: `${pct(a.p90) - pct(a.p10)}%` }"
          >
            <i class="sab__mid" :style="{ bottom: `${((a.p50 - a.p10) / (a.p90 - a.p10)) * 100}%` }" />
          </div>
        </div>
        <span class="sab__year">{{ String(a.year).slice(2) }}</span>
      </div>
    </div>
    <div class="sab__legend">
      <span><i class="sab__dot sab__dot--band" />faixa do pessimista ao otimista (p10 a p90)</span>
      <span><i class="sab__dot sab__dot--mid" />mediana</span>
    </div>
  </div>
</template>

<style scoped>
/* A década num cartão branco (segunda passada, 08/12/2026): cada ano é um trilho no painel creme (sem cartão
   com sombra por coluna), a faixa no azul claro e a mediana no cobalto; legenda 13px. */
.sab { padding: clamp(20px, 2.4vw, 28px); }
.sab__grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: clamp(8px, 1.4vw, 20px); height: 260px; align-items: end; }
.sab__col { display: flex; flex-direction: column; align-items: center; gap: 10px; height: 100%; opacity: 0; transform: translateY(12px); transition: opacity var(--nu-dur-lenta) var(--nu-ease-saida), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.sab__col--in { opacity: 1; transform: none; }
.sab__range { position: relative; width: 100%; max-width: 72px; flex: 1; background: var(--nu-painel); border-radius: var(--nu-r-cartao-p); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); overflow: hidden; }
.sab__band { position: absolute; left: 8px; right: 8px; border-radius: var(--nu-r-pill); background: var(--nu-blue-pale); }
.sab__mid { position: absolute; left: 0; right: 0; height: 4px; border-radius: var(--nu-r-pill); background: var(--nu-blue); }
.sab__year { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.sab__legend { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--nu-cartao-fio); display: flex; gap: 8px 22px; flex-wrap: wrap; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.sab__legend span { display: inline-flex; align-items: center; gap: 7px; }
.sab__dot { width: 8px; height: 8px; border-radius: 50%; }
.sab__dot--band { background: var(--nu-blue-pale); box-shadow: inset 0 0 0 1px var(--nu-blue-soft); }
.sab__dot--mid { background: var(--nu-blue); }
</style>
