<script setup lang="ts">
// O preço grande do topo com os dígitos que trocam suavemente (o numericText
// do app): cada caractere é uma casa, e só a casa que mudou sobe e esmaece.
// Quando a mira passa pelo gráfico, o preço acompanha o dia dela. O SSR
// entrega o texto inteiro, casa por casa, sem cópia escondida. O valor
// escondido da /carteira ('R$ ••••••', 05/11/2026) leva os pontos menores: no
// tamanho do herói, o "•" pesaria mais que os números.
const props = defineProps<{ valor: string; continuo?: boolean }>()
const casas = computed(() => [...props.valor].map((c, i) => ({ c, k: `${i}-${c}` })))
// Na carteira, o texto acompanha a mira imediatamente. Só a posição visual
// de cada dígito tem inércia. Novas leituras aproveitam o movimento em curso.
const numero = ref<HTMLElement>()
if (import.meta.client && props.continuo) {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)')
  const movimento = new Map<HTMLElement, { y: number; impulso: number; resposta: number }>()
  let quadro = 0
  let anterior = 0

  function parar() {
    cancelAnimationFrame(quadro)
    quadro = 0
    for (const el of movimento.keys()) el.style.removeProperty('transform')
    movimento.clear()
  }

  function mover(tempo: number) {
    quadro = 0
    const dt = Math.max(0, tempo - anterior)
    anterior = tempo
    const decaimento = Math.exp(-dt / 56)
    for (const [el, m] of movimento) {
      // O tempo entre quadros mantém o mesmo gesto em telas de 60 e 120 Hz.
      m.y += (m.impulso - m.y) * (1 - Math.exp(-dt / m.resposta))
      m.impulso *= decaimento
      if (!el.isConnected || Math.max(Math.abs(m.y), Math.abs(m.impulso)) < .0008) {
        el.style.removeProperty('transform')
        movimento.delete(el)
      } else {
        el.style.transform = `translateY(${m.y}em)`
      }
    }
    if (movimento.size) quadro = requestAnimationFrame(mover)
  }

  watch(() => props.valor, (atual, antes) => {
    if (!numero.value || reduzir.matches) return
    const deslocamento = atual.length - antes.length
    const subiu = deslocamento ? deslocamento > 0 : atual > antes
    for (let i = 0; i < atual.length; i++) {
      if (atual[i] === antes[i - deslocamento] || !/\d/.test(atual[i]!)) continue
      const el = numero.value.children[i] as HTMLElement | undefined
      if (!el) continue
      const m = movimento.get(el) ?? { y: 0, impulso: 0, resposta: 24 + 16 * i / atual.length }
      m.impulso = Math.max(-.073, Math.min(.073, m.impulso * .45 + (subiu ? -.065 : .065)))
      movimento.set(el, m)
    }
    if (!quadro && movimento.size) {
      anterior = performance.now()
      quadro = requestAnimationFrame(mover)
    }
  }, { flush: 'post' })

  reduzir.addEventListener('change', parar)
  onBeforeUnmount(() => {
    reduzir.removeEventListener('change', parar)
    parar()
  })
}
</script>

<template>
  <span ref="numero" class="tpr">
    <span v-for="(x, i) in casas" :key="continuo ? casas.length - i : i" class="tpr__casa">
      <span v-if="continuo" class="tpr__c">{{ x.c }}</span>
      <Transition v-else name="tpr">
        <span :key="x.k" class="tpr__c" :class="{ 'tpr__c--ponto': x.c === '•' }">{{ x.c === ' ' ? '\u00a0' : x.c }}</span>
      </Transition>
    </span>
  </span>
</template>

<style scoped>
.tpr { display: inline-flex; font-variant-numeric: tabular-nums; white-space: nowrap; }
.tpr__casa { position: relative; display: inline-block; overflow: hidden; }
.tpr__c { display: inline-block; }
.tpr__c--ponto { transform: scale(.55); margin: 0 -.09em; opacity: .85; }
/* a casa que troca: sobe e esmaece no tempo de hover dos tokens (o preço acompanha a mira) */
.tpr-enter-active, .tpr-leave-active { transition: transform var(--nu-dur-media) var(--nu-ease-saida), opacity var(--nu-dur-media) var(--nu-ease-cor); }
.tpr-leave-active { position: absolute; left: 0; top: 0; }
.tpr-enter-from { transform: translateY(40%); opacity: 0; }
.tpr-leave-to { transform: translateY(-40%); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .tpr-enter-active, .tpr-leave-active { transition: none; } }
</style>
