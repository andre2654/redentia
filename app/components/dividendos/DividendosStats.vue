<script setup lang="ts">
// Os números do topo de /dividendos/[ticker]. São os MESMOS itens de antes,
// com os mesmos valores e as mesmas fontes; o accent é o do próximo
// pagamento anunciado.
// D1Dividendos (07/12/2026): moram no topo azul da moldura nova. O primeiro
// (o dividend yield, quando existe) é o número grande (NuAzulNumero), com o
// rótulo e a fonte embaixo; os demais ficam numa fileira sob um fio branco,
// como as barras da agenda. Até 07/12 era o cartão carvão com a faixa da marca.
import type { AcaoStatRow } from '~/types/acao'

const props = defineProps<{ items: AcaoStatRow[] }>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()
const heroi = computed(() => props.items[0] ?? null)
const demais = computed(() => props.items.slice(1))
// as colunas seguem o total (nada de casa vazia na fileira): até 4 numa linha; 5 a 8 em duas fileiras iguais
const colunas = computed(() => { const n = demais.value.length; return n <= 4 ? n : Math.ceil(n / 2) })
const contexto = (s: AcaoStatRow) => ({ id: `dividendos:${sobre.value}:${s.l}`, tipo: 'proventos', rotulo: rotuloComSobre(s.l, sobre.value), texto: `${s.l}${sobre.value ? ` (${sobre.value})` : ''}: ${s.v}${s.fonte ? ` · ${s.fonte}` : ''}` })
</script>

<template>
  <div class="dvs" :aria-label="sobre ? `Proventos de ${sobre}` : 'Proventos'" role="group">
    <div v-if="heroi" v-contexto-chat="contexto(heroi)" class="dvs__heroi">
      <NuAzulNumero tag="p" :valor="heroi.v" :rotulo="`${heroi.l}: ${heroi.v}`" class="dvs__num" />
      <span class="dvs__heroi-l">{{ heroi.l }}<template v-if="heroi.fonte"> · <span class="dvs__fonte">{{ heroi.fonte }}</span></template></span>
    </div>
    <div v-if="demais.length" class="dvs__grid" :style="{ '--dvs-n': colunas }" :class="{ 'dvs__grid--impar': demais.length % 2 === 1 }">
      <div v-for="(s, i) in demais" :key="s.l" v-contexto-chat="contexto(s)" class="dvs__card" :style="{ animationDelay: `${0.7 + i * 0.09}s` }">
        <span class="dvs__label">{{ s.l }}</span>
        <span class="dvs__value" :class="{ 'dvs__value--green': s.accent === 'green' }">{{ s.v }}</span>
        <span v-if="s.fonte" class="dvs__fonte">{{ s.fonte }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dvs { display: flex; flex-direction: column; gap: 22px; min-width: 0; color: var(--nu-white); }
.dvs__heroi { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dvs__num.nan { font-size: clamp(64px, 8.6vw, 124px); font-weight: var(--nu-w-medio); margin-left: -4px; }
.dvs__heroi-l { font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); }
.dvs__grid {
  display: grid; grid-template-columns: repeat(var(--dvs-n, 3), minmax(0, 1fr)); gap: 16px 24px;
  padding-top: 16px; border-top: 1px solid color-mix(in srgb, var(--nu-white) 35%, transparent);
}
.dvs__card { display: flex; flex-direction: column; gap: 4px; min-width: 0; animation: nu-t4pop .5s cubic-bezier(.2, .8, .2, 1) both; }
.dvs__label { color: var(--nu-azul-apoio); font-size: 13.5px; font-weight: var(--nu-w-medio); }
.dvs__value {
  color: var(--nu-white); font-size: 22px; font-weight: var(--nu-w-forte); letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums; line-height: 1.2; overflow-wrap: anywhere;
}
.dvs__value--green { color: var(--nu-azul-alta); }
.dvs__fonte { color: var(--nu-azul-apoio); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-texto); line-height: 1.4; opacity: .9; }
@media (max-width: 1023px) {
  .dvs__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  /* total ímpar: o último ocupa a fileira inteira (sem a casa vazia) */
  .dvs__grid--impar > :last-child { grid-column: 1 / -1; }
  .dvs__value { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { .dvs__card { animation: none; } }
</style>
