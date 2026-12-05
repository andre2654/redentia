<script setup lang="ts">
// Faixa de cenário: uma simulação é uma faixa (pessimista, central, otimista),
// nunca um número só. Em carvão (o papel dos cenários, brief 5.4): a régua com
// o trecho entre as pontas aceso e a bandeirinha fincada no caso central, que é
// o número grande. Abaixo, as três marcas com o valor. Conversa 14 do brief.
import type { FaixaDeCenario } from '~/types/chat-pecas'

const props = defineProps<{ peca: FaixaDeCenario }>()

const unidade = computed(() => props.peca.unidade ?? 'brl')
const fmt = (v: number) => valorDaPeca(v, unidade.value)
const pos = computed(() => posicoesDaFaixa(props.peca.pessimista, props.peca.central, props.peca.otimista))
const casos = computed(() => [
  { chave: 'pessimista', rotulo: 'Pessimista', valor: props.peca.pessimista },
  { chave: 'central', rotulo: 'Central', valor: props.peca.central },
  { chave: 'otimista', rotulo: 'Otimista', valor: props.peca.otimista },
])

const rotulo = computed(() => {
  const p = props.peca
  return `${p.titulo}${p.horizonte ? `, em ${p.horizonte}` : ''}: pessimista ${fmt(p.pessimista)}, central ${fmt(p.central)}, otimista ${fmt(p.otimista)}. É projeção, não previsão.`
})
</script>

<template>
  <PecaMoldura tom="carvao" :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <div class="pcn__topo">
      <p class="pcn__central"><span class="pcn__central-rot">Caso central</span>{{ fmt(peca.central) }}</p>
      <span v-if="peca.horizonte" class="pcn__horizonte">{{ peca.horizonte }}</span>
    </div>

    <div class="pcn__regua" aria-hidden="true">
      <span class="pcn__trilho" />
      <span class="pcn__faixa" :style="{ left: `${pos.pessimista * 100}%`, width: `${(pos.otimista - pos.pessimista) * 100}%` }" />
      <span class="pcn__marca pcn__marca--ponta" :style="{ left: `${pos.pessimista * 100}%` }" />
      <span class="pcn__marca pcn__marca--ponta" :style="{ left: `${pos.otimista * 100}%` }" />
      <span class="pcn__marca pcn__marca--central" :style="{ left: `${pos.central * 100}%` }" />
      <span class="pcn__bandeira" :style="{ left: `${pos.central * 100}%` }"><ChatBandeira haste :largura="16" cor="var(--nu-blue-on-dark)" /></span>
    </div>

    <dl class="pcn__casos">
      <div v-for="c in casos" :key="c.chave" class="pcn__caso" :class="`pcn__caso--${c.chave}`">
        <dt>{{ c.rotulo }}</dt>
        <dd>{{ fmt(c.valor) }}</dd>
      </div>
    </dl>
    <p class="pcn__aviso">Projeção, não previsão.</p>
  </PecaMoldura>
</template>

<style scoped>
.pcn__topo { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.pcn__central { display: flex; flex-direction: column; gap: 2px; margin: 0; color: var(--nu-white); font-size: 30px; font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-display); line-height: 1.05; overflow-wrap: anywhere; }
.pcn__central-rot { color: var(--nu-on-dark-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-caixa); text-transform: uppercase; }
.pcn__horizonte { padding: 3px 10px; border-radius: var(--nu-r-pill); background: var(--nu-dark-chip); color: var(--nu-on-dark); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); white-space: nowrap; }

/* a régua: o trilho, o trecho aceso entre as pontas e a bandeira no central */
.pcn__regua { position: relative; height: 12px; margin: 44px 8px 0; }
.pcn__trilho { position: absolute; inset: 4px 0; border-radius: var(--nu-r-pill); background: var(--nu-dark-line); }
.pcn__faixa {
  position: absolute; top: 2px; bottom: 2px; border-radius: var(--nu-r-pill); background: var(--nu-blue-soft-35);
  transform-origin: center; animation: pcn-abrir var(--nu-dur-entrada) var(--nu-ease-troca) both;
}
@keyframes pcn-abrir { from { transform: scaleX(0); opacity: 0; } }
.pcn__marca { position: absolute; top: 50%; border-radius: 50%; transform: translate(-50%, -50%); }
.pcn__marca--ponta { width: 8px; height: 8px; background: var(--nu-blue-soft); }
.pcn__marca--central { width: 12px; height: 12px; background: var(--nu-blue-on-dark); box-shadow: 0 0 0 4px var(--nu-blue-soft-18); }
.pcn__bandeira {
  position: absolute; top: 50%; transform: translate(-4.3%, -100%);
  animation: pcn-fincar var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--nu-dur-entrada) - 160ms);
}
@keyframes pcn-fincar { from { opacity: 0; transform: translate(-4.3%, -80%); } }

.pcn__casos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 18px 0 0; }
.pcn__caso { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.pcn__caso--central { align-items: center; text-align: center; }
.pcn__caso--otimista { align-items: flex-end; text-align: right; }
.pcn__caso dt { color: var(--nu-on-dark-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); }
.pcn__caso dd { margin: 0; max-width: 100%; color: var(--nu-cream-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pcn__caso--central dd { color: var(--nu-white); }
.pcn__aviso { margin: 14px 0 0; color: var(--nu-on-dark-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); }
</style>
