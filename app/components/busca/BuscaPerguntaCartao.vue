<script setup lang="ts">
// "Perguntar à Aportou" em destaque (07/12/2026, quadros Y1BuscaPergunta e
// Y1BuscaSemResultado): o cartão creme com o fio, o ícone azul, o texto entre
// aspas e o botão "Perguntar ↵" à direita. Aparece no alto quando o texto é
// uma pergunta e no "sem resultado", sempre como opção da lista (o Enter
// pergunta). Os portões são os de sempre (a página chama o painel.perguntar).
const props = defineProps<{
  id: string
  texto: string
  apoio: string
  ativo: boolean
}>()
const emit = defineEmits<{ (e: 'perguntar'): void; (e: 'marcar'): void }>()
</script>

<template>
  <button
    :id="props.id" type="button" class="bpc" :class="{ 'bpc--ativo': props.ativo }"
    role="option" :aria-selected="props.ativo"
    @click="emit('perguntar')" @mousemove="!props.ativo && emit('marcar')"
  >
    <span class="bpc__icone" aria-hidden="true"><BuscaIcone nome="pergunta" :tamanho="20" /></span>
    <span class="bpc__txt">
      <span class="bpc__titulo">Perguntar à Aportou: <span class="bpc__q">«{{ props.texto }}»</span></span>
      <span class="bpc__apoio">{{ props.apoio }}</span>
    </span>
    <span class="bpc__botao" aria-hidden="true">Perguntar <kbd class="bpc__kbd">↵</kbd></span>
  </button>
</template>

<style scoped>
.bpc {
  display: flex; align-items: center; gap: 16px; width: 100%; padding: 16px; border: 0; border-radius: 18px; text-align: left;
  background: var(--bsc-marcada); box-shadow: inset 0 0 0 1px var(--nu-line-2); font: inherit; color: var(--nu-ink); cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.bpc:not(.bpc--ativo) { background: var(--bsc-painel); box-shadow: inset 0 0 0 1px var(--bsc-cartao-fio); }
.bpc:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.bpc__icone {
  width: 44px; height: 44px; flex: none; border-radius: 12px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--nu-blue), var(--nu-ciano)); color: var(--nu-white); box-shadow: 0 6px 14px -8px rgba(37, 99, 235, .8);
}
.bpc__txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.bpc__titulo { font-size: 17px; font-weight: var(--nu-w-forte); overflow-wrap: anywhere; }
.bpc__q { color: var(--nu-blue); }
.bpc__apoio { font-size: 13.5px; color: var(--nu-gray); }
.bpc__botao {
  flex: none; height: 44px; padding: 0 18px; border-radius: 999px; display: flex; align-items: center; gap: 10px;
  background: var(--nu-enviar-aceso); color: var(--nu-white); font-size: 14.5px; font-weight: var(--nu-w-medio);
  box-shadow: 0 10px 22px -10px rgba(37, 99, 235, .8); transition: filter var(--nu-dur-media) var(--nu-ease-cor);
}
.bpc:hover .bpc__botao { filter: brightness(1.06); }
.bpc__kbd { font: inherit; font-size: 12px; line-height: 1; background: rgba(255, 255, 255, .18); border-radius: 7px; padding: 3px 7px; }
@media (max-width: 1023px) {
  .bpc { gap: 12px; padding: 14px; }
  .bpc__titulo { font-size: 15px; }
  .bpc__botao { display: none; }
}
@media (prefers-reduced-motion: reduce) { .bpc, .bpc__botao { transition: none; } }
</style>
