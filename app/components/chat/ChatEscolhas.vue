<script setup lang="ts">
// Os botões e a lista de escolha da resposta da IA (05/12/2026, o motor novo):
// embaixo da última bolha. Tocar manda `envia ?? rotulo` como mensagem da
// pessoa (a mesma função do campo) e desliga o conjunto, com o escolhido
// marcado. Conjuntos de respostas anteriores chegam já desligados.
// No site a lista é uma pilha de pílulas, com a descrição numa linha.
// Alvo de toque de 44px.
import type { Botoes, Lista } from '~/types/chat-pecas'
import { textoDaEscolha } from '~/types/chat-pecas'

const props = defineProps<{
  botoes?: Botoes
  lista?: Lista
  /** o que a pessoa já escolheu (o texto enviado) */
  escolha?: string
  /** só o conjunto da última resposta, fora do streaming, aceita toque */
  ativo: boolean
}>()
const emit = defineEmits<{ (e: 'escolher', texto: string): void }>()

const desligado = computed(() => !props.ativo || !!props.escolha)
function escolher(texto: string) {
  if (desligado.value) return
  emit('escolher', texto)
}
</script>

<template>
  <div v-if="botoes?.botoes.length" class="ces" role="group" aria-label="Respostas rápidas">
    <button
      v-for="(b, k) in botoes.botoes" :key="b.rotulo" type="button" class="ces__botao"
      :class="{ 'ces__botao--escolhido': escolha === textoDaEscolha(b) }" :style="{ '--k': k }"
      :disabled="desligado" :aria-pressed="escolha === textoDaEscolha(b)"
      @click="escolher(textoDaEscolha(b))"
    >{{ b.rotulo }}</button>
  </div>

  <div v-else-if="lista?.itens.length" class="ces ces--lista" role="group" :aria-label="lista.chamada">
    <p class="ces__chamada">{{ lista.chamada }}</p>
    <button
      v-for="(i, k) in lista.itens" :key="i.rotulo" type="button" class="ces__item"
      :class="{ 'ces__item--escolhido': escolha === textoDaEscolha(i) }" :style="{ '--k': k }"
      :disabled="desligado" :aria-pressed="escolha === textoDaEscolha(i)"
      @click="escolher(textoDaEscolha(i))"
    >
      <span class="ces__item-rot">{{ i.rotulo }}</span>
      <span v-if="i.descricao" class="ces__item-desc">{{ i.descricao }}</span>
    </button>
  </div>
</template>

<style scoped>
.ces { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; padding-left: 40px; }
.ces--lista { flex-direction: column; flex-wrap: nowrap; align-items: stretch; gap: 6px; }

/* os botões (segunda passada, 08/12/2026: um desenho só, no painel e na tela cheia, o do X1Chat): a pílula
   branca de fio creme, a tinta carvão; o hover acende o fio cobalto; a escolhida é o azul cheio; as que
   ficaram para trás, a areia apagada */
.ces__botao {
  min-height: 44px; max-width: 100%; padding: 8px 18px; border: 0; border-radius: var(--nu-r-pill); cursor: pointer;
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno);
  color: var(--nu-ink); font: inherit; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.3;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata));
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ces__botao:hover:not(:disabled) { box-shadow: inset 0 0 0 1.5px var(--nu-blue); color: var(--nu-blue-text); }
.ces__botao:active:not(:disabled) { transform: scale(.98); }
.ces__botao--escolhido, .ces__botao--escolhido:disabled { background: var(--nu-blue); color: var(--nu-white); box-shadow: none; }

/* a lista: pílulas empilhadas, o rótulo e a descrição numa linha */
.ces__chamada { margin: 0 0 2px 4px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.ces__item {
  min-height: 44px; width: 100%; padding: 8px 16px; border: 0; border-radius: var(--nu-r-cartao-p); cursor: pointer; text-align: left;
  display: flex; flex-direction: column; justify-content: center; gap: 1px;
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno);
  color: var(--nu-ink); font: inherit;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata));
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ces__item:hover:not(:disabled) { box-shadow: inset 0 0 0 1.5px var(--nu-blue); }
.ces__item:active:not(:disabled) { transform: scale(.99); }
.ces__item-rot, .ces__item-desc { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ces__item-rot { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.35; }
.ces__item-desc { color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-texto); line-height: 1.35; }
.ces__item--escolhido, .ces__item--escolhido:disabled { box-shadow: inset 0 0 0 2px var(--nu-blue); background: var(--nu-blue-tint); }

/* desligado: o conjunto fica, sem chamar o toque; o escolhido segue marcado */
.ces__botao:disabled, .ces__item:disabled { cursor: default; }
/* a resposta que ficou para trás (X1Chat): a pílula areia de fio, sobre base lisa */
.ces__botao:disabled:not(.ces__botao--escolhido) { box-shadow: inset 0 0 0 1px var(--nu-line-2); color: var(--nu-gray); background: var(--nu-page); }
.ces__botao:focus-visible, .ces__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ces__item:disabled:not(.ces__item--escolhido) { background: var(--nu-page); }
.ces__item:disabled:not(.ces__item--escolhido) .ces__item-rot { color: var(--nu-gray-3); }

@media (max-width: 760px) { .ces { padding-left: 34px; } }
</style>
