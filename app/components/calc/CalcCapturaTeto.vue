<script setup lang="ts">
// O alerta depende do resultado. A newsletter permanece no rodapé.
const props = defineProps<{
  ticker: string
  /** o preço teto médio do resultado; null some com o alerta */
  alvo: number | null
}>()

const emit = defineEmits<{ ativo: [valor: boolean] }>()
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const papel = computed(() => props.ticker.trim().toUpperCase())
const alvoFmt = computed(() => (props.alvo != null && props.alvo > 0 ? brl.format(props.alvo) : null))

const { pending, criar, criado, confirmacao, erro, etapa, emailPendente, enviando, erroEntrega, pedirCodigo, confirmarCodigo, ligarResumo } = inject<ReturnType<typeof useAlertaPrecoTeto> | null>('alertaPaginaTeto', null) ?? useAlertaPrecoTeto(papel, () => props.alvo)
const emailAlerta = ref('')
const codigo = ref('')
const entrega = computed(() => criado.value?.entrega ?? null)
// O alerta deste papel foi criado nesta visita: a confirmação fica. Se o alvo
// da calculadora já é outro (slider mexido, ou a volta do login recalculou),
// aparece também a troca para o valor de agora.
const confirmado = computed(() => !!criado.value && criado.value.ticker === papel.value)
const alvoMudou = computed(() => confirmado.value && props.alvo != null && Math.abs(criado.value!.alvo - props.alvo) >= 0.005)

watch([confirmado, alvoMudou], () => emit('ativo', confirmado.value && !alvoMudou.value), { immediate: true })
</script>

<template>
  <div class="cct">
    <div v-if="alvoFmt || confirmado || erro" class="cct__bloco">
      <p v-if="!confirmado && alvoFmt" class="cct__texto">Alerta grátis por e-mail no fechamento do pregão em que {{ papel }} cruzar {{ alvoFmt }}.</p>
      <p v-if="confirmado" :class="entrega === 'email' ? 'cct__ok' : 'cct__nota'" role="status">{{ confirmacao }}</p>

      <!-- Sem e-mail confirmado (entrou pelo celular): confirma um aqui. -->
      <template v-if="confirmado && entrega === 'sem-email'">
        <form v-if="etapa === 'email'" class="cct__linha" @submit.prevent="pedirCodigo(emailAlerta)">
          <input v-model="emailAlerta" type="email" required autocomplete="email" inputmode="email" placeholder="seu@email.com" aria-label="Seu e-mail" class="cct__input">
          <button type="submit" class="cct__btn cct__btn--linha" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar código' }}</button>
        </form>
        <form v-else class="cct__linha" @submit.prevent="confirmarCodigo(codigo)">
          <p class="cct__texto cct__texto--cheio">Mandamos um código para {{ emailPendente }}. Ele vale 10 minutos.</p>
          <input v-model="codigo" type="text" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Código de 6 dígitos" aria-label="Código" class="cct__input">
          <button type="submit" class="cct__btn cct__btn--linha" :disabled="enviando">{{ enviando ? 'Confirmando…' : 'Confirmar' }}</button>
        </form>
      </template>
      <button v-if="confirmado && entrega === 'desligado'" type="button" class="cct__btn" :disabled="enviando" @click="ligarResumo()">
        {{ enviando ? 'Ligando…' : 'Ligar o resumo por e-mail' }}
      </button>
      <p v-if="erroEntrega" class="cct__erro" role="alert">{{ erroEntrega }}</p>

      <button v-if="alvoFmt && (!confirmado || alvoMudou)" type="button" class="cct__btn" :disabled="pending" @click="criar()">
        {{ pending ? 'Criando o alerta…' : alvoMudou ? `Trocar o alerta para ${alvoFmt}` : 'Criar alerta para ' + alvoFmt }}
      </button>
      <p v-if="erro" class="cct__erro" role="alert">{{ erro }}</p>
    </div>
    <p v-else role="status">Consultando o alerta…</p>
  </div>
</template>

<style scoped>
.cct { display: grid; gap: 12px; margin-top: 20px; min-width: 0; }
.cct__bloco {
  position: relative; min-width: 0;
  padding: 0;
}
.cct__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); letter-spacing: -.1px; overflow-wrap: break-word; }
.cct__texto { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.55; overflow-wrap: break-word; }
.cct__btn {
  margin-top: 8px; max-width: 100%; background: var(--nu-hn-tinta); color: var(--nu-white); border: none;
  border-radius: 8px; padding: 12px 20px; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte);
  white-space: normal; overflow-wrap: break-word; text-align: center;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cct__btn:hover { background: var(--nu-blue-hover); }
.cct__btn:active:not(:disabled) { transform: scale(.98); }
.cct__btn:disabled { opacity: .6; cursor: default; }
.cct__btn--linha { margin-top: 0; flex-shrink: 0; }
.cct__linha { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.cct__input {
  flex: 1 1 200px; min-width: 0;
  background: var(--nu-white); color: var(--nu-ink);
  border: 1px solid var(--nu-cream-line); border-radius: var(--nu-r-pill);
  padding: 10px 16px; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cct__input:hover { border-color: var(--nu-borda-campo); }
.cct__input:focus { outline: 3px solid var(--nu-blue); outline-offset: 1px; border-color: var(--nu-blue); }
.cct__legal { margin: 10px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-texto); overflow-wrap: break-word; }
.cct__legal a { color: inherit; text-decoration: underline; }
.cct__ok { margin: 12px 0 0; color: var(--nu-green-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5; overflow-wrap: break-word; }
.cct__nota { margin: 12px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5; overflow-wrap: break-word; }
.cct__texto--cheio { flex: 1 1 100%; margin: 0; }
.cct__erro { margin: 10px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); overflow-wrap: break-word; }
/* 390px: o campo e o botão empilham, cada um na largura do cartão. A partir
   de 760px voltam para a mesma linha do hub. */
@media (max-width: 759px) {
  .cct__linha { flex-direction: column; align-items: stretch; }
  .cct__input { flex-basis: auto; width: 100%; }
  .cct__btn--linha { width: 100%; }
}
</style>
