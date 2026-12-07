<script setup lang="ts">
// O campo do painel do chat (02/11/2026; vestido como a caixa de conversa nova
// em 07/12/2026, X1ChatPainel): o mesmo anel, o mesmo miolo branco e a mesma
// barra de baixo da NuConversa (anexar, o contexto, WhatsApp e enviar, que
// acende com texto e vira parar enquanto a resposta chega). O painel segue
// com o campo dele porque precisa do que a NuConversa ainda não tem: os chips
// do que a pessoa mostrou da página (removíveis), o texto posto de fora sem
// enviar (preencher) e várias linhas (Enter envia, Shift+Enter quebra).
// No painel o contexto não é um seletor: é o que vai junto da pergunta (o
// ativo da página, a carteira de quem assina ou o mercado).
import type { ContextoDoChat } from '~/composables/useChatPainel'
import type { IconeDaMoldura } from '~/utils/moldura'

const props = defineProps<{
  modelValue: string
  contextos: ContextoDoChat[]
  streaming: boolean
  /** o chip que acabou de entrar, para o "pop" */
  novoId?: string | null
  /** o convite do campo ("Responda ou pergunte"); o nome acessível não muda */
  convite?: string
  /** o que a Aportou lê junto: { rotulo, ticker?, bancos?, icone? } */
  contexto?: { rotulo: string; ticker?: string; bancos?: string[]; icone?: IconeDaMoldura } | null
  /** o link do WhatsApp com o que foi digitado */
  whatsapp?: string | null
}>()
const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  (e: 'enviar'): void
  (e: 'parar'): void
  (e: 'remover', id: string): void
  (e: 'anexar'): void
}>()

const campo = ref<HTMLTextAreaElement | null>(null)
const focado = ref(false)
const botao = computed<'apagado' | 'aceso' | 'parar'>(() => (props.streaming ? 'parar' : props.modelValue.trim() ? 'aceso' : 'apagado'))

function ajustar() {
  const el = campo.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 132)}px`
}
watch(() => props.modelValue, () => nextTick(ajustar))
// o painel monta o campo já com o texto quando alguém o preenche de fora (o
// Simular e o Perguntar dos avisos da /carteira, 07/11/2026): sem ajustar na
// montagem, a pergunta longa ficava numa linha só, rolada, com o começo
// escondido sob os chips
onMounted(ajustar)

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    if (!props.streaming) emit('enviar')
  }
}
function apertar() {
  if (botao.value === 'parar') emit('parar')
  else if (botao.value === 'aceso') emit('enviar')
  else focar()
}

function focar() { campo.value?.focus() }
defineExpose({ focar })
</script>

<template>
  <div class="cco" :class="{ 'cco--foco': focado }">
    <div class="cco__anel">
      <span aria-hidden="true" class="cco__giro nu-cv-spin" />
      <div class="cco__miolo" @click.self="focar">
        <TransitionGroup v-if="contextos.length" tag="div" name="cco-chip" class="cco__chips" aria-label="O que vai junto da pergunta">
          <span v-for="c in contextos" :key="c.id" class="cco__chip" :class="{ 'cco__chip--novo': c.id === novoId }">
            <ChatIconeContexto :tipo="c.tipo" />
            <span class="cco__chip-txt">{{ c.rotulo }}</span>
            <button type="button" class="cco__chip-x" :aria-label="`Tirar ${c.rotulo}`" @click="emit('remover', c.id)">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </span>
        </TransitionGroup>
        <textarea
          ref="campo" class="cco__campo" rows="1" enterkeyhint="send"
          :value="modelValue" :placeholder="convite || 'Pergunte à Aportou'" aria-label="Pergunte à Aportou"
          @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
          @keydown="onKey" @focus="focado = true" @blur="focado = false"
        />
        <div class="cco__barra">
          <div class="cco__esq">
            <button type="button" class="cco__redondo" aria-label="Mostrar um pedaço da página à Aportou" title="Clique em algo da página para mostrar à Aportou" @click="emit('anexar')">
              <MolduraIcone nome="mais" :tamanho="18" />
            </button>
            <span v-if="contexto" class="cco__contexto" :title="`A Aportou lê: ${contexto.rotulo}`">
              <span v-if="contexto.bancos?.length" class="cco__bancos" aria-hidden="true">
                <span v-for="(b, i) in contexto.bancos" :key="i" :class="`cco__banco cco__banco--${i}`">{{ b }}</span>
              </span>
              <ChatLogoDoAtivo v-else-if="contexto.ticker" :ticker="contexto.ticker" :tamanho="22" :raio="6" />
              <span v-else class="cco__ctx-ico" aria-hidden="true"><MolduraIcone :nome="contexto.icone ?? 'mercado'" :tamanho="14" /></span>
              <span class="cco__ctx-nome">{{ contexto.rotulo }}</span>
            </span>
          </div>
          <div class="cco__dir">
            <a
              v-if="whatsapp" :href="whatsapp" target="_blank" rel="noopener" class="cco__zap"
              title="O que você digitou segue com você para o WhatsApp" aria-label="Continuar no WhatsApp com o que você digitou"
            >
              <MolduraIcone nome="whatsapp" :tamanho="18" />
            </a>
            <button
              type="button" class="cco__enviar" :class="`cco__enviar--${botao}`"
              :aria-label="botao === 'parar' ? 'Parar a resposta' : 'Enviar pergunta'" :aria-disabled="botao === 'apagado' ? 'true' : undefined"
              @click="apertar"
            >
              <span v-if="botao === 'parar'" class="cco__quadrado" aria-hidden="true" />
              <MolduraIcone v-else nome="enviar" :tamanho="18" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* o anel da NuConversa: o fio fino, a luz que gira por dentro e o miolo branco */
.cco__anel {
  position: relative; padding: 1px; overflow: hidden; border-radius: var(--nu-r-conversa);
  background: var(--nu-conversa-contorno); box-shadow: var(--nu-conversa-sombra);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.cco--foco .cco__anel { box-shadow: var(--nu-conversa-foco), var(--nu-conversa-sombra); }
.cco__giro { position: absolute; left: 50%; top: 50%; width: 1000px; height: 1000px; margin: -500px 0 0 -500px; background: var(--nu-conversa-anel); }
.cco__miolo {
  position: relative; border-radius: calc(var(--nu-r-conversa) - 1px); background: var(--nu-conversa-fundo);
  box-shadow: inset 0 1px 0 var(--nu-white); min-height: 104px; padding: 14px 12px 12px 18px;
  display: flex; flex-direction: column; justify-content: space-between; gap: 8px; cursor: text;
}
.cco__chips { display: flex; flex-wrap: wrap; gap: 6px; }
.cco__chip {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%;
  padding: 4px 4px 4px 10px; border-radius: var(--nu-r-pill);
  background: var(--nu-band); color: var(--nu-ink); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio);
}
.cco__chip--novo { animation: cco-pop var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.cco__chip-txt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 180px; }
.cco__chip-x {
  position: relative; width: 22px; height: 22px; border: 0; border-radius: 50%; padding: 0; display: grid; place-items: center; cursor: pointer;
  background: transparent; color: var(--nu-gray);
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), color var(--nu-dur-rapida) var(--nu-ease-cor);
}
/* o alvo de toque é maior que o círculo */
.cco__chip-x::after { content: ''; position: absolute; inset: -11px -8px; }
.cco__chip-x:hover { background: var(--nu-ink); color: var(--nu-white); }
.cco__campo {
  width: 100%; min-height: 26px; resize: none; border: 0; outline: 0; background: transparent; padding: 0;
  font: inherit; color: var(--nu-ink); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.6;
  max-height: 132px; overflow-y: auto; caret-color: var(--nu-blue);
}
/* o anel é o foco do campo: o contorno global não entra por cima dele */
.cco__campo:focus-visible { outline: 0; }
.cco__campo::placeholder { color: var(--nu-placeholder); opacity: 1; }

.cco__barra { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-left: -6px; }
.cco__esq, .cco__dir { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cco__dir { flex: none; gap: 10px; }
.cco__redondo {
  width: 36px; height: 36px; flex: none; border: 1px solid var(--nu-conversa-fio); background: var(--nu-white); border-radius: 50%; padding: 0;
  display: grid; place-items: center; color: var(--nu-lateral-texto); cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.cco__redondo:hover { background: var(--nu-band); color: var(--nu-ink); }
.cco__contexto {
  display: flex; align-items: center; gap: 7px; height: 34px; min-width: 0; padding: 0 12px 0 6px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-conversa-fio); background: var(--nu-conversa-chip); color: var(--nu-ink);
  font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap;
}
.cco__ctx-nome { overflow: hidden; text-overflow: ellipsis; }
.cco__ctx-ico { width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--nu-blue-bg); color: var(--nu-blue); display: grid; place-items: center; }
.cco__bancos { display: flex; }
.cco__banco {
  width: 20px; height: 20px; flex: none; border-radius: 50%; display: grid; place-items: center; font-size: 8px; font-weight: var(--nu-w-medio);
  box-shadow: 0 0 0 1.5px var(--nu-white); position: relative; text-transform: lowercase;
}
.cco__banco + .cco__banco { margin-left: -4px; }
.cco__banco--0 { z-index: 3; background: var(--nu-ink); color: var(--nu-white); }
.cco__banco--1 { z-index: 2; background: var(--nu-lateral-kbd); color: var(--nu-ink); }
.cco__banco--2 { background: var(--nu-blue-pale); color: var(--nu-ink); }
.cco__zap {
  width: 40px; height: 40px; flex: none; border-radius: 50%; border: 1px solid var(--nu-lateral-fio); background: var(--nu-conversa-chip);
  display: grid; place-items: center; color: var(--nu-whatsapp-tinta);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cco__zap:hover { background: var(--nu-white); border-color: var(--nu-line); color: var(--nu-whatsapp-tinta); }
.cco__enviar {
  width: 40px; height: 40px; flex: none; border: 0; padding: 0; border-radius: 50%; display: grid; place-items: center; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cco__enviar--apagado { background: var(--nu-enviar-apagado); color: var(--nu-enviar-apagado-tinta); cursor: default; }
.cco__enviar--aceso { background: var(--nu-enviar-aceso); color: var(--nu-white); box-shadow: var(--nu-enviar-sombra); }
.cco__enviar--aceso:hover { filter: brightness(1.06); }
.cco__enviar--aceso:active { transform: scale(.94); }
.cco__enviar--parar { background: var(--nu-ink); box-shadow: var(--nu-parar-sombra); animation: cco-pop var(--nu-dur-media) var(--nu-ease-saida) both; }
.cco__quadrado { width: 12px; height: 12px; border-radius: 3px; background: var(--nu-white); }
:is(.cco__redondo, .cco__zap, .cco__enviar, .cco__chip-x):focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.cco-chip-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida); }
.cco-chip-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-cor); }
.cco-chip-enter-from, .cco-chip-leave-to { opacity: 0; transform: scale(.9); }
@keyframes cco-pop { from { transform: scale(.8); opacity: 0; } to { transform: none; opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .cco__chip--novo, .cco__enviar--parar { animation: none; }
  .cco__anel, .cco__redondo, .cco__zap, .cco__enviar { transition: none; }
}
</style>
