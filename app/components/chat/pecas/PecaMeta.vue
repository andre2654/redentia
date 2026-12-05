<script setup lang="ts">
// Barra de meta: o progresso de uma meta que a pessoa definiu. Em sálvia (o
// papel da meta, brief 5.4): a bandeirinha cobalto fincada no ponto atual da
// barra e outra, apagada, na chegada. Meta batida: a da chegada acende.
// Conversa 16 do brief.
import type { BarraDeMeta } from '~/types/chat-pecas'

const props = defineProps<{ peca: BarraDeMeta }>()

const unidade = computed(() => props.peca.unidade ?? 'brl')
const fmt = (v: number) => valorDaPeca(v, unidade.value, { sinal: false })
const prog = computed(() => progressoDaMeta(props.peca.atual, props.peca.alvo))
const chegou = computed(() => prog.value.fracao >= 1)

const rotulo = computed(() => {
  const p = props.peca
  return `${p.titulo}: ${fmt(p.atual)} de ${fmt(p.alvo)}, ${prog.value.pct}%${chegou.value ? ', meta alcançada' : `; faltam ${fmt(prog.value.falta)}`}`
})
</script>

<template>
  <PecaMoldura tom="salvia" :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <p class="pmt__valor"><span class="pmt__atual">{{ fmt(peca.atual) }}</span> <span class="pmt__de">de {{ fmt(peca.alvo) }}</span></p>

    <div class="pmt__barra" aria-hidden="true">
      <span class="pmt__trilho"><span class="pmt__cheio" :style="{ width: `${prog.fracao * 100}%` }" /></span>
      <span v-if="!chegou" class="pmt__bandeira pmt__bandeira--agora" :style="{ left: `${prog.fracao * 100}%` }"><ChatBandeira haste :largura="18" /></span>
      <span class="pmt__bandeira pmt__bandeira--chegada" :style="{ left: '100%' }"><ChatBandeira haste :largura="18" :apagada="!chegou" :cor="chegou ? 'var(--nu-blue)' : 'var(--nu-ink)'" /></span>
    </div>

    <p class="pmt__pe">
      <span class="pmt__pct">{{ prog.pct }}%</span>
      <span class="pmt__falta">{{ chegou ? 'Meta alcançada' : `Faltam ${fmt(prog.falta)}` }}</span>
    </p>
  </PecaMoldura>
</template>

<style scoped>
.pmt__valor { margin: 0; display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; line-height: 1.1; }
.pmt__atual { color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-display); }
.pmt__de { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }

/* a barra com as duas bandeiras fincadas; a folga à direita deixa o pano da chegada caber */
.pmt__barra { position: relative; margin: 40px 22px 0 0; height: 12px; }
.pmt__trilho { position: absolute; inset: 0; border-radius: var(--nu-r-pill); background: var(--nu-sage-soft); box-shadow: inset 0 0 0 1px var(--nu-sage-line); overflow: hidden; }
.pmt__cheio {
  display: block; height: 100%; border-radius: inherit; background: var(--nu-blue);
  transform-origin: left; animation: pmt-encher var(--nu-dur-entrada) var(--nu-ease-troca) both;
}
@keyframes pmt-encher { from { transform: scaleX(0); } }
.pmt__bandeira { position: absolute; top: 50%; transform: translate(-4.3%, -100%); }
.pmt__bandeira--agora { animation: pmt-fincar var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--nu-dur-entrada) - 120ms); }
@keyframes pmt-fincar { from { opacity: 0; transform: translate(-4.3%, -80%); } }

.pmt__pe { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 12px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.pmt__pct { font-weight: var(--nu-w-forte); }
.pmt__falta { min-width: 0; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
