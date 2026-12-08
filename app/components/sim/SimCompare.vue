<script setup lang="ts">
// PROTÓTIPO /simulacao — comparação A vs B, v3 (iterações do dono, 25/08:
// card-painel "não agradou", frase editorial "não ficou claro"). Agora é um
// PLACAR: duas colunas simétricas, cada uma na COR da sua curva no gráfico
// (azul = sua carteira, âmbar = proposta), mediana como número grande e o
// delta como badge — o formato universal de comparação.
import type { SimResult } from './simMock'
import { fmtBRL } from './simMock'

const props = defineProps<{ a: SimResult; b: SimResult }>()
const emit = defineEmits<{ clear: []; edit: [] }>()

const fmtPct = (v: number) => `${v > 0 ? '+' : ''}${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`

const valeA = computed(() => props.a.shockSummary?.totalPct ?? 0)
const valeB = computed(() => props.b.shockSummary?.totalPct ?? 0)
const delta = computed(() => props.b.final.p50 - props.a.final.p50)
const anchorDiff = computed(() => Math.abs(props.a.assumptions.anchor - props.b.assumptions.anchor) / props.a.assumptions.anchor > 0.01)
</script>

<template>
  <div v-contexto-chat="{ id: 'sim:comparar', tipo: 'grafico', rotulo: 'Carteira A x B' }" class="scp">
    <div class="scp__col">
      <div class="scp__head">
        <i class="scp__dot scp__dot--a" aria-hidden="true" />
        <span class="scp__name">Sua carteira</span>
      </div>
      <b class="scp__big">{{ fmtBRL(a.final.p50) }}</b>
      <span class="scp__sub">em 10 anos, mediana · vale {{ fmtPct(valeA) }}</span>
    </div>

    <div class="scp__col scp__col--b">
      <div class="scp__head">
        <i class="scp__dot scp__dot--b" aria-hidden="true" />
        <span class="scp__name">Proposta</span>
        <span class="scp__acts">
          <button type="button" class="scp__act nu-link-sublinhado" @click="emit('edit')">editar</button>
          <button type="button" class="scp__act nu-link-sublinhado" @click="emit('clear')">descartar</button>
        </span>
      </div>
      <b class="scp__big scp__big--b">
        {{ fmtBRL(b.final.p50) }}
        <em class="scp__delta" :class="delta < 0 ? 'nu-tabela__var--queda' : 'nu-tabela__var--alta'">{{ delta > 0 ? '+' : '−' }}{{ fmtBRL(Math.abs(delta)) }}</em>
      </b>
      <span class="scp__sub">em 10 anos, mediana · vale {{ fmtPct(valeB) }}<template v-if="anchorDiff"> · parte de {{ fmtBRL(b.assumptions.anchor) }}</template></span>
    </div>
  </div>
</template>

<style scoped>
/* A e B no painel creme dentro do cartão do gráfico (segunda passada, 08/12/2026): o nome 14/600 sem caixa
   alta, o número 30/500, a diferença em texto colorido (nunca selo cheio) */
.scp {
  margin-top: 20px; display: grid; grid-template-columns: 1fr 1fr;
  background: var(--nu-painel); border-radius: var(--nu-r-cartao-p); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) backwards;
}
.scp__col { padding: 20px 24px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.scp__col--b { border-left: 1px solid var(--nu-painel-fio); }
.scp__head { display: flex; align-items: center; gap: 8px; margin-bottom: 2px; }
.scp__dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.scp__dot--a { background: var(--nu-blue); }
.scp__dot--b { background: var(--nu-amber-fill); }
.scp__name { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.scp__big {
  color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums; line-height: 1.1; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;
}
.scp__delta { font-size: 15px; font-weight: var(--nu-w-medio); font-style: normal; letter-spacing: 0; }
.scp__sub { color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.scp__acts { margin-left: auto; display: inline-flex; gap: 14px; }
.scp__act { font-size: 13.5px; }
@media (max-width: 700px) {
  .scp { grid-template-columns: 1fr; }
  .scp__col--b { border-left: none; border-top: 1px solid var(--nu-painel-fio); }
}
</style>
