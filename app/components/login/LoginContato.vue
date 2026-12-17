<script setup lang="ts">
import { formatarCelular } from '~/utils/assinatura'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string; celular?: boolean; erro?: boolean }>()
const valor = defineModel<string>({ required: true })
const campo = ref<HTMLInputElement>()
defineExpose({ focar: () => campo.value?.focus() })

function digitar(e: Event) {
  const el = e.target as HTMLInputElement
  const original = el.value
  const formatado = props.celular ? formatarCelular(original) : original
  if (formatado !== original) {
    // Ao corrigir o DDD, mantenha o cursor junto ao dígito editado.
    const fim = original.length - (el.selectionStart ?? original.length)
    el.value = formatado
    const pos = Math.max(0, formatado.length - fim)
    el.setSelectionRange(pos, pos)
  }
  valor.value = formatado
}
</script>

<template>
  <div class="contato">
    <label :for="id">{{ celular ? 'Celular com DDD' : 'E-mail' }}</label>
    <div class="contato__caixa" :class="{ 'contato__caixa--erro': erro }">
      <span v-if="celular">+55</span>
      <input
        :id="id" :key="celular ? 'tel' : 'email'" ref="campo" v-bind="$attrs" :value="valor" required
        :type="celular ? 'tel' : 'email'" :inputmode="celular ? 'tel' : 'email'" :name="celular ? 'phone' : 'email'"
        :autocomplete="celular ? 'tel-national' : 'email'" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="false"
        :placeholder="celular ? '(11) 90000-0000' : 'voce@email.com'" :aria-invalid="!!erro" @input="digitar"
      >
    </div>
  </div>
</template>

<style scoped>
.contato { text-align: left; min-width: 0; }
.contato label { display: block; font: 600 14px/1.4 var(--nu-font); color: var(--nu-hn-tinta); margin-bottom: 8px; }
.contato__caixa { display: flex; align-items: center; background: var(--nu-white); border: 1px solid var(--nu-borda-campo); border-radius: 12px; overflow: hidden; }
.contato__caixa:hover { border-color: var(--nu-hn-cinza); }
.contato__caixa:focus-within { border-color: var(--nu-blue); box-shadow: 0 0 0 3px var(--nu-blue-tint); }
.contato__caixa.contato__caixa--erro { border-color: var(--nu-red); }
.contato__caixa span { padding: 0 14px 0 16px; border-right: 1px solid var(--nu-line); font: 500 16px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; color: var(--nu-hn-cinza-2); }
.contato input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; padding: 0 16px; height: 54px; color: var(--nu-hn-tinta); font: 400 17px var(--nu-font); caret-color: var(--nu-blue); }
.contato input::placeholder { color: var(--nu-hn-cinza); opacity: .9; }
</style>
