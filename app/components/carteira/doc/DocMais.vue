<script setup lang="ts">
// "Ver em detalhe": uma linha que abre o que a seção guarda (a lista inteira,
// os riscos, a cadeia). O conteúdo só monta quando abre pela primeira vez, e
// fica montado depois (as buscas de dentro não se repetem).
//
// 07/12/2026 (identidade-nova.md, "Sanfona / FAQ"): cada linha é um cartão
// branco do canvas, com a pergunta em 18px 600, o apoio em 15px cinza e o "+"
// no círculo creme de 32px, que vira "−" aberto. O que abre fica dentro do
// mesmo cartão; quem usa troca os cartões de dentro pelo painel creme (nada de
// cartão branco dentro de cartão branco).
const props = defineProps<{ titulo: string; sub?: string; id?: string }>()
const aberto = defineModel<boolean>({ default: false })
const jaAbriu = ref(aberto.value)
watch(aberto, (v) => { if (v) jaAbriu.value = true })
const uid = useId()
const idCorpo = computed(() => `${props.id ?? uid}-corpo`)
</script>

<template>
  <div :id="id" class="dma" :class="{ 'dma--aberto': aberto }">
    <button type="button" class="dma__b" :aria-expanded="aberto" :aria-controls="idCorpo" @click="aberto = !aberto">
      <span class="dma__txt"><span class="dma__t">{{ titulo }}</span><span v-if="sub" class="dma__s">{{ sub }}</span></span>
      <span class="dma__mais" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14" /><path class="dma__vertical" d="M12 5v14" /></svg>
      </span>
    </button>
    <div v-if="jaAbriu" v-show="aberto" :id="idCorpo" class="dma__corpo"><slot /></div>
  </div>
</template>

<style scoped>
.dma {
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
  scroll-margin-top: 24px;
}
.dma + .dma { margin-top: 12px; }
.dma__b {
  display: flex; align-items: center; gap: 20px; width: 100%; min-height: 68px; padding: 18px 28px; border: 0; border-radius: var(--nu-r-cartao-g);
  background: transparent; color: var(--nu-ink); font: inherit; text-align: left; cursor: pointer;
}
.dma__b:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.dma__txt { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
.dma__t { font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.dma__s { color: var(--nu-gray); font-size: 15px; line-height: 1.45; }
.dma__mais {
  flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%;
  background: var(--nu-painel); color: var(--nu-ink);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.dma__b:hover .dma__mais { background: var(--nu-linha-marcada); }
.dma__vertical { transform-origin: 12px 12px; transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.dma--aberto .dma__vertical { transform: rotate(90deg); opacity: 0; }
.dma__corpo { padding: 4px 28px 28px; }
@media (max-width: 1023px) {
  .dma__b { padding: 16px 20px; gap: 14px; }
  .dma__t { font-size: 17px; }
  .dma__s { font-size: 14px; }
  .dma__corpo { padding: 0 20px 20px; }
}
@media (prefers-reduced-motion: reduce) { .dma__vertical { transition: none; } }
</style>
