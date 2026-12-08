<script setup lang="ts">
// O campo da /busca (07/12/2026, quadro Y1Busca): buscar e perguntar num campo
// só, encaixado na borda do azul como a caixa de conversa (o mesmo anel que
// gira devagar, o mesmo brilho embaixo, a mesma sombra; tokens --nu-conversa-*).
// À direita: vazio, o atalho ⌘K; com texto, o "limpar"; quando o texto é uma
// pergunta, também o botão de enviar (pergunta à Aportou).
// O campo é um combobox: o foco fica nele e as setas andam na lista
// (aria-activedescendant aponta a linha marcada; quem decide é a página).
const props = defineProps<{
  modelValue: string
  /** id da linha marcada na lista, para o leitor de tela */
  ativoId: string | null
  /** a lista abaixo tem linhas */
  comLista: boolean
  /** o texto é uma pergunta: aparece o botão de enviar */
  pergunta: boolean
}>()
const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  (e: 'tecla', ev: KeyboardEvent): void
  (e: 'perguntar'): void
}>()

const input = ref<HTMLInputElement | null>(null)
const foco = ref(false)
// no celular o texto do quadro é mais curto (Y1BuscaVazio_cel); troca depois de montar, sem mexer na hidratação
const placeholder = ref('Busque um ativo ou pergunte à Aportou')
onMounted(() => { if (window.matchMedia('(max-width: 1023px)').matches) placeholder.value = 'Busque um ativo ou pergunte' })

function limpar() {
  emit('update:modelValue', '')
  input.value?.focus()
}

defineExpose({
  focus: (selecionar = false) => {
    input.value?.focus()
    if (selecionar) input.value?.select()
  },
})
</script>

<template>
  <div class="bcp nu-t4-in" :class="{ 'bcp--foco': foco }">
    <div aria-hidden="true" class="bcp__brilho nu-t4-glow" />
    <div class="bcp__anel">
      <span aria-hidden="true" class="bcp__giro nu-cv-spin" />
      <div class="bcp__miolo" @click="input?.focus()">
        <BuscaIcone nome="lupa" :tamanho="22" class="bcp__lupa" />
        <input
          ref="input"
          type="search"
          class="bcp__input"
          :value="props.modelValue"
          :placeholder="placeholder"
          aria-label="Buscar ativo, calculadora, ranking ou perguntar à Aportou"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="busca-lista"
          :aria-expanded="props.comLista"
          :aria-activedescendant="props.ativoId ?? undefined"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="search"
          @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
          @focus="foco = true"
          @blur="foco = false"
          @keydown="emit('tecla', $event)"
        >
        <div class="bcp__dir">
          <template v-if="props.modelValue">
            <button
              type="button" class="bcp__limpar" :class="{ 'bcp__limpar--leve': props.pergunta }"
              aria-label="Limpar a busca" @click.stop="limpar"
            >
              <BuscaIcone nome="fechar" :tamanho="16" />
            </button>
            <button
              v-if="props.pergunta" type="button" class="bcp__enviar" aria-label="Perguntar à Aportou"
              @click.stop="emit('perguntar')"
            >
              <BuscaIcone nome="subir" :tamanho="20" />
            </button>
          </template>
          <kbd v-else class="bcp__kbd" aria-hidden="true">⌘K</kbd>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bcp { position: relative; z-index: 2; }
.bcp__brilho {
  position: absolute; left: 60px; right: 60px; top: 30px; bottom: -6px; z-index: 0; border-radius: 48px;
  background: var(--nu-conversa-brilho); filter: blur(28px); opacity: .45; pointer-events: none;
}
.bcp__anel {
  position: relative; z-index: 1; padding: 1.5px; overflow: hidden; border-radius: 25px;
  background: var(--nu-conversa-contorno); box-shadow: var(--nu-conversa-sombra);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.bcp--foco .bcp__anel { box-shadow: var(--nu-conversa-foco), var(--nu-conversa-sombra); }
.bcp__giro { position: absolute; left: 50%; top: 50%; width: 1200px; height: 1200px; margin: -600px 0 0 -600px; background: var(--nu-conversa-anel); }
.bcp__miolo {
  position: relative; display: flex; align-items: center; gap: 14px; height: 76px; padding: 0 16px 0 24px;
  border-radius: 23.5px; background: var(--nu-conversa-fundo); box-shadow: inset 0 1px 0 var(--nu-white); cursor: text;
}
.bcp__lupa { color: var(--nu-blue); }
.bcp__input {
  flex: 1; min-width: 0; height: 100%; padding: 0; border: 0; outline: 0; background: transparent;
  font: inherit; font-size: 22px; font-weight: 400; letter-spacing: -0.01em; color: var(--nu-ink); caret-color: var(--nu-blue);
  -webkit-appearance: none; appearance: none;
}
.bcp__input:focus-visible { outline: 0; }
.bcp__input::-webkit-search-cancel-button { display: none; }
.bcp__input::placeholder { color: var(--nu-gray); opacity: 1; }
.bcp__dir { display: flex; align-items: center; gap: 10px; flex: none; }
.bcp__kbd {
  font: inherit; font-size: 12px; font-weight: var(--nu-w-medio); line-height: 1; color: var(--nu-gray-3);
  padding: 3px 7px; border-radius: 7px; background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-conversa-fio), 0 1px 0 var(--nu-conversa-fio);
}
.bcp__limpar {
  width: 36px; height: 36px; border: 0; border-radius: 999px; display: grid; place-items: center; cursor: pointer;
  background: var(--nu-cream-2); color: var(--nu-gray-3); -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.bcp__limpar:hover { background: var(--nu-line-2); color: var(--nu-ink); }
.bcp__limpar:active { transform: scale(.92); }
.bcp__limpar--leve { background: transparent; }
.bcp__limpar:focus-visible, .bcp__enviar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.bcp__enviar {
  width: 44px; height: 44px; border: 0; border-radius: 999px; display: grid; place-items: center; cursor: pointer;
  background: var(--nu-enviar-aceso); color: var(--nu-white); box-shadow: var(--nu-enviar-sombra);
  transition: transform var(--nu-dur-rapida) var(--nu-ease-saida), filter var(--nu-dur-media) var(--nu-ease-cor);
}
.bcp__enviar:hover { filter: brightness(1.06); }
.bcp__enviar:active { transform: scale(.94); }

@media (max-width: 1023px) {
  .bcp__brilho { left: 24px; right: 24px; filter: blur(22px); }
  .bcp__anel { border-radius: 22px; }
  .bcp__miolo { height: 56px; gap: 10px; padding: 0 10px 0 16px; border-radius: 20.5px; }
  .bcp__lupa { width: 20px; height: 20px; }
  .bcp__input { font-size: 17px; }
  .bcp__kbd { display: none; }
  .bcp__limpar { width: 32px; height: 32px; }
  .bcp__enviar { width: 38px; height: 38px; }
}
@media (prefers-reduced-motion: reduce) {
  .bcp__anel, .bcp__limpar, .bcp__enviar { transition: none; }
  .bcp__limpar:active, .bcp__enviar:active { transform: none; }
}
</style>
