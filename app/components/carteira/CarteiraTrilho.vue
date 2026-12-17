<script setup lang="ts">
import type { ResultadoDaCarteira } from '~/utils/resultadoDaCarteira'
import { direcao } from '~/utils/resultadoDaCarteira'
import { brl0, brl2 } from '~/utils/carteiraVisao'
import { pctComSinal } from '~/utils/diaDaCarteira'

const props = defineProps<{ resultado?: ResultadoDaCarteira | null }>()
const { mask } = useHiddenValues()
const ganho = computed(() => {
  const r = props.resultado
  if (r?.ganho == null || r.ganhoPct == null || !r.custo) return null
  // Compare só posições com custo conhecido. O trecho colorido é a diferença entre os valores.
  const hoje = r.custo + r.ganho
  const max = Math.max(hoje, r.custo)
  const sentido = direcao(r.ganho)
  const sinal = sentido === 'flat' ? '' : sentido === 'up' ? '+' : '−'
  const moeda = Math.abs(r.ganho) < 1 ? brl2 : brl0
  return {
    sentido,
    valor: mask(sinal + moeda(Math.abs(r.ganho))),
    pct: pctComSinal(r.ganhoPct),
    parcial: r.comCusto < r.linhas.length ? r.comCusto + ' de ' + r.linhas.length + ' ativos' : '',
    compra: mask(brl2(r.custo)),
    hoje: mask(brl2(hoje)),
    diferenca: sentido === 'flat' ? 0 : Math.abs(r.ganho) / max * 100,
  }
})
</script>

<template>
  <figure v-if="ganho" class="ctr" :class="'ctr--' + ganho.sentido" data-clarity-mask="true">
    <figcaption>
      <p class="ctr__rotulo">Desde a compra<span v-if="ganho.parcial"> · {{ ganho.parcial }}</span></p>
      <div class="ctr__saldo">
        <strong>{{ ganho.valor }}</strong>
        <span class="ctr__pct">
          <svg v-if="ganho.sentido !== 'flat'" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>
          {{ ganho.pct }}
        </span>
      </div>
      <p class="ctr__nota">Só o que você ainda tem, sem vendas nem proventos.</p>
    </figcaption>
    <div class="ctr__grafico">
      <dl>
        <div><dt>Na compra</dt><dd>{{ ganho.compra }}</dd></div>
        <div><dt>Hoje</dt><dd>{{ ganho.hoje }}</dd></div>
      </dl>
      <div class="ctr__faixa" aria-hidden="true">
        <span :style="{ width: ganho.diferenca + '%' }" />
      </div>
    </div>
  </figure>
  <p v-else class="ctr__nota">Falta o preço de compra para calcular a variação.</p>
</template>

<style scoped>
.ctr {
  --tom: var(--nu-blue); --texto: var(--nu-blue-text); --fundo: var(--nu-blue-bg);
  display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1fr); gap: clamp(26px, 5cqi, 68px);
  align-items: center; margin: 0; padding: var(--espaco); border-radius: 14px; background: var(--nu-hn-painel);
}
.ctr--down { --tom: var(--nu-red); --texto: var(--nu-red-text); --fundo: var(--nu-red-bg); }
.ctr--flat { --tom: var(--nu-hn-cinza); --texto: var(--nu-hn-tinta); --fundo: var(--nu-hn-papel); }
.ctr__rotulo, .ctr__nota, .ctr__grafico { margin: 0; font: 400 15px/1.4 var(--nu-font); color: var(--nu-hn-cinza); }
.ctr__saldo { display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; margin-block: 10px 14px; }
.ctr__saldo strong { font: 300 clamp(38px,5.2cqi,60px)/1 var(--nu-hn-serifa); letter-spacing: -.04em; overflow-wrap: anywhere; }
.ctr__pct { display: inline-flex; align-items: center; gap: 4px; padding: 5px 9px; border-radius: 8px; color: var(--texto); background: var(--fundo); font: 550 15px/1.3 var(--nu-font); }
.ctr--down .ctr__pct svg { transform: scaleY(-1); }
.ctr__grafico { container: comparacao / inline-size; }
.ctr__grafico dl { display: flex; align-items: end; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; }
.ctr__grafico dl div:last-child { margin-left: auto; text-align: right; }
.ctr__grafico dd { margin: 3px 0 0; font-weight: 550; color: var(--nu-hn-tinta); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ctr__faixa { height: 22px; border-radius: 3px; overflow: hidden; background: var(--nu-hn-cinza); mask-image: repeating-linear-gradient(to left, black 0 5px, transparent 5px 8px); }
.ctr__faixa span { display: block; height: 100%; margin-left: auto; background: var(--tom); }
@container comparacao (max-width: 310px) {
  .ctr__grafico dl { font-size: 14px; }
}
@container secao (max-width: 720px) {
  .ctr { grid-template-columns: minmax(0,1fr); gap: 22px; }
  .ctr__nota { font-size: 14px; }
  .ctr__faixa { height: 18px; }
}
@media (prefers-reduced-motion: no-preference) {
  .ctr__faixa { animation: alcance .55s var(--nu-ease-saida) both; }
}
@keyframes alcance { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
</style>
