<script setup lang="ts">
// Campo de valor e os números do resultado. Tudo empilha em 390 px: nada de
// tabela com rolagem lateral. O R$ fica ao lado do campo, não por cima.
// Robustez (11/11/2026): os valores prontos são o NuTrilho (escolher um entre
// poucos: a pílula carvão desliza até o novo; com um valor digitado que não é
// nenhum deles, nenhum fica aceso); o campo escurece a borda sob o ponteiro; o
// número do resultado troca com um fade curto nos tokens.
// Repasse da identidade (07/12/2026): o cartão carvão com a faixa da marca
// saiu. O resultado é o painel creme do canvas dentro do cartão branco da
// página (o "Dados que a Aportou puxou" da ZPrecoTeto), o primeiro número em
// cobalto; o rótulo "O resultado" e os textos são os de sempre.
// Segunda passada (08/12/2026): o campo é a .nu-campo-moeda da base (48px, o foco da
// base); os números em tinta; as fontes juntas no pé do painel, sem repetir.
import { lerValorBr, valorQuantoRende, dinheiroFmt, VALOR_PADRAO } from '~/utils/quanto-rende'
import type { OpcaoDoTrilho } from '~/components/nu/NuTrilho.vue'

const props = defineProps<{
  modelValue: number
  cards: { rotulo: string; valor: string; fonte: string }[]
  aviso: string
}>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()
const emit = defineEmits<{ 'update:modelValue': [v: number] }>()

const texto = ref(dinheiroFmt(props.modelValue).replace(/^R\$\s*/, ''))
// rótulos curtos ("R$ 100 mil"): o trilho cabe na coluna sem cortar o último
const curto = (a: number) => (a >= 1000 ? `R$ ${a / 1000} mil` : dinheiroFmt(a))
const atalhos: OpcaoDoTrilho<number>[] = [1000, 5000, 10_000, 100_000].map((a) => ({ valor: a, rotulo: curto(a) }))
// a fonte de cada número uma vez só, no pé do painel (cada uma repetia a de cima)
const fontes = computed(() => [...new Set(props.cards.map((c) => c.fonte).flatMap((f) => f.split(/(?<=\.)\s+(?=Fonte:)/)).map((f) => f.trim()).filter(Boolean))])

function aplicar(bruto: number) {
  const n = valorQuantoRende(bruto)
  emit('update:modelValue', n)
  texto.value = dinheiroFmt(n).replace(/^R\$\s*/, '')
}
function aoDigitar(e: Event) {
  const t = (e.target as HTMLInputElement).value
  texto.value = t
  const n = lerValorBr(t)
  if (n != null && n >= 1 && n <= 100_000_000) emit('update:modelValue', Math.round(n * 100) / 100)
}
function aoSair() {
  aplicar(lerValorBr(texto.value) ?? props.modelValue)
}
</script>

<template>
  <div class="qr">
    <div class="qr__entrada">
      <div class="qr__campo">
        <label class="qr__rotulo" for="quanto-rende-valor">Valor</label>
        <label class="nu-campo-moeda qr__linha">
          <span class="nu-campo-moeda__prefixo" aria-hidden="true">R$</span>
          <input
            id="quanto-rende-valor"
            class="nu-campo qr__input"
            :value="texto"
            inputmode="decimal"
            autocomplete="off"
            spellcheck="false"
            :aria-label="`Valor, padrão ${dinheiroFmt(VALOR_PADRAO)}`"
            @input="aoDigitar"
            @blur="aoSair"
            @keydown.enter.prevent="aoSair"
          >
        </label>
        <NuTrilho :opcoes="atalhos" :model-value="modelValue" tamanho="p" rotulo="Valores prontos" largo class="qr__atalhos" @update:model-value="aplicar" />
      </div>
      <p class="qr__aviso">{{ aviso }}</p>
      <div v-if="$slots.default" class="qr__notas"><slot /></div>
    </div>

    <!-- o resultado: o painel creme; o número troca com um fade curto -->
    <div class="qr__cards nu-painel" aria-live="polite">
      <p class="qr__cards-rotulo">O resultado</p>
      <article v-for="c in cards" :key="c.rotulo" v-contexto-chat="{ id: `quanto-rende:${sobre}:${c.rotulo}`, tipo: 'proventos', rotulo: rotuloComSobre(c.rotulo, sobre), texto: `${c.rotulo}${sobre ? ` (${sobre})` : ''}: ${c.valor}. ${c.fonte}` }" class="qr__card">
        <h3 class="qr__card-rotulo">{{ c.rotulo }}</h3>
        <Transition name="qr-n" mode="out-in">
          <p :key="c.valor" class="qr__card-valor">{{ c.valor }}</p>
        </Transition>
      </article>
      <p v-for="f in fontes" :key="f" class="qr__card-fonte">{{ f }}</p>
    </div>
  </div>
</template>

<style scoped>
.qr {
  max-width: 1080px; margin: clamp(28px, 4vw, 40px) auto 0;
  display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(24px, 3vw, 36px); align-items: start;
}
@media (min-width: 900px) { .qr { grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr); column-gap: clamp(32px, 4vw, 56px); } }
.qr__entrada { min-width: 0; }
.qr__campo { max-width: 520px; min-width: 0; }
.qr__rotulo { display: block; margin: 0 0 8px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); }
.qr__input { width: 100%; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.qr__atalhos { margin-top: 12px; max-width: 100%; }

.qr__cards { min-width: 0; padding: 20px 24px; }
.qr__cards-rotulo { margin: 0 0 4px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.qr__card { padding: 14px 0; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.qr__card + .qr__card { border-top: 1px solid var(--nu-painel-fio); }
.qr__card-rotulo { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.35; }
.qr__card-valor {
  margin: 0; color: var(--nu-ink); font-size: clamp(26px, 2.6vw, 34px); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.1; font-variant-numeric: tabular-nums; overflow-wrap: anywhere;
}
.qr__card-fonte { margin: 0; padding-top: 12px; border-top: 1px solid var(--nu-painel-fio); color: var(--nu-gray); font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.qr__card-fonte + .qr__card-fonte { padding-top: 4px; border-top: 0; }
@media (max-width: 1023px) { .qr__cards { padding: 16px 20px; } }
/* o número que muda: sai e volta com um fade curto (rápido o bastante para quem digita) */
.qr-n-enter-active, .qr-n-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor); }
.qr-n-enter-from, .qr-n-leave-to { opacity: 0; }
.qr__aviso { margin: 24px 0 0; color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio); line-height: 1.5; max-width: 72ch; }
.qr__notas { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.qr__notas :deep(p) { margin: 0; color: var(--nu-gray); font-size: 13.5px; line-height: 1.5; max-width: 72ch; overflow-wrap: anywhere; }
@media (prefers-reduced-motion: reduce) { .qr-n-enter-active, .qr-n-leave-active { transition: none; } }
</style>
