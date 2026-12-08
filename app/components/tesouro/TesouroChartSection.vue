<script setup lang="ts">
// Seção dark do histórico (mesma anatomia da AcaoChartSection): H2 + toggle
// preço↔taxa + TesouroRangeTabs, stats à esquerda (NuStatList dark) e
// TesouroChart full-bleed sangrando à direita/embaixo via margens negativas
// casadas com o padding da seção. A série chega do useTesouroTitle (client,
// cacheada por range); estados de carga/indisponível são honestos.
// Robustez (11/11/2026): o eixo (Preço/Taxa) e o período são o trilho da base
// (NuTrilho, tom escuro) no lugar das pílulas feitas à mão; a seção entra ao
// rolar (v-revelar) e o estado sem histórico tem o desenho dos estados de lista.
// Repasse da identidade (07/12/2026): a faixa carvão de borda a borda saiu. A
// seção fica na régua da coluna: o título de 30px e os controles em cima, e o
// histórico (os números e o gráfico) no cartão branco do canvas, com o trilho
// claro e o gráfico no tom claro. Texto e ordem iguais.
// Segunda passada (08/12/2026): o "Histórico" é o rótulo azul da seção (sem
// caixa alta), os números são a lista de pares da base (`.nu-pares`), e a seção
// fica a um respiro de bloco (--nu-respiro-bloco) do bloco de cima.
import type { TesouroChartMode, TesouroRange, TesouroSeriesPoint } from '~/types/tesouro'

const props = defineProps<{
  name: string
  points: TesouroSeriesPoint[]
  stats: { l: string; v: string }[]
  range: TesouroRange
  mode: TesouroChartMode
  rangeLoading: boolean
  currentLabel: string
  unavailable: boolean
}>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()

const emit = defineEmits<{ 'update:range': [TesouroRange]; 'update:mode': [TesouroChartMode] }>()

const RANGE_LABEL: Record<TesouroRange, string> = {
  '30d': '30 dias',
  '6m': '6 meses',
  '1y': '12 meses',
  '5y': '5 anos',
  full: 'todo o histórico',
}
const heading = computed(() => RANGE_LABEL[props.range])

const MODES: { valor: TesouroChartMode; rotulo: string }[] = [
  { valor: 'price', rotulo: 'Preço' },
  { valor: 'rate', rotulo: 'Taxa' },
]
</script>

<template>
  <section v-contexto-chat="{ id: `tesouro-grafico:${sobre}`, tipo: 'grafico', rotulo: rotuloComSobre('Gráfico', sobre.replace(/^Tesouro\s+/i, '')) }" v-revelar class="tcs">
    <div class="tcs__head">
      <div>
        <p class="nu-secao__rotulo">Histórico</p>
        <h2 class="nu-secao__titulo tcs__title">{{ name }}<br>em {{ heading }}.</h2>
      </div>
      <div class="tcs__controls">
        <NuTrilho :opcoes="MODES" :model-value="mode" tamanho="p" rotulo="Eixo do gráfico" @update:model-value="emit('update:mode', $event)" />
        <TesouroRangeTabs :model-value="range" tom="claro" :disabled="rangeLoading" @update:model-value="emit('update:range', $event)" />
      </div>
    </div>
    <p class="tcs__legend">
      {{ mode === 'rate' ? 'Taxa de venda (% a.a.)' : 'Preço de venda (R$)' }} · valores diários do Tesouro Nacional
    </p>
    <div class="tcs__cols nu-cartao-b">
      <div v-if="stats.length" class="tcs__stats">
        <dl class="nu-pares">
          <div v-for="s in stats" :key="s.l"><dt>{{ s.l }}</dt><dd>{{ s.v }}</dd></div>
        </dl>
      </div>
      <div class="tcs__chart">
        <TesouroChart
          v-if="points.length >= 2"
          :points="points" :mode="mode" pill-label="Venda hoje" :current-label="currentLabel" claro
        />
        <!-- loading é sempre esqueleto (contrato da Aportou) -->
        <div v-else-if="rangeLoading || (!unavailable && points.length < 2)" class="tcs__sk" aria-busy="true" aria-label="Carregando o histórico">
          <NuSkeleton variant="block" tone="cream" width="100%" height="100%" radius="card" />
        </div>
        <div v-else class="tcs__state" role="status">
          <span class="tcs__state-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M4 19h16" /><path d="M5 15.5 9.5 11l3 3L19 7.5" /></svg></span>
          <p class="tcs__state-txt">Histórico indisponível agora. Os dados do título acima continuam valendo.</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tcs { margin-top: var(--nu-respiro-bloco); padding: 0 var(--nu-coluna); }
.tcs__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px 24px; flex-wrap: wrap; }
.tcs__head > div { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.tcs__controls { display: flex; align-items: center; gap: 12px 16px; flex-wrap: wrap; }
.tcs__legend { margin: 8px 0 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); }
/* o cartão branco: os números à esquerda, o gráfico à direita */
.tcs__cols { display: flex; gap: 24px 40px; align-items: stretch; margin-top: var(--nu-respiro-titulo); padding: 24px 32px; flex-wrap: wrap; overflow: hidden; }
.tcs__stats { flex: 0 1 280px; min-width: min(240px, 100%); align-self: center; }
.tcs__chart { flex: 1 1 420px; min-width: min(280px, 100%); position: relative; height: clamp(240px, 26vw, 340px); }
.tcs__sk { position: absolute; inset: 0; }
/* sem histórico: o desenho dos estados de lista, no cartão */
.tcs__state {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px;
  padding: 0 24px; text-align: center;
}
.tcs__state-ic {
  display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%;
  background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); color: var(--nu-ink);
}
.tcs__state-ic svg { width: 20px; height: 20px; }
.tcs__state-txt { margin: 0; max-width: 40ch; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }
@media (max-width: 1023px) { .tcs__cols { padding: 20px; } }
</style>
