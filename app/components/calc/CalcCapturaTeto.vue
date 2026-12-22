<script setup lang="ts">
// O alerta de preço no pé do cartão da calculadora, aberto (21/12/2026). De
// 17/12 a 21/12 ele ficou atrás de um sino sem nome, e quem calculava não o via.
// Pede conta: sem sessão, a folha de conta sobe aqui com o papel e o alvo, e o
// alerta é criado em seguida (useAlertaPrecoTeto). A newsletter permanece no rodapé.
const props = defineProps<{
  ticker: string
  /** o preço teto médio do resultado; null some com o alerta */
  alvo: number | null
}>()

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const papel = computed(() => props.ticker.trim().toUpperCase())
const alvoFmt = computed(() => (props.alvo != null && props.alvo > 0 ? brl.format(props.alvo) : null))

const bloco = ref<HTMLElement | null>(null)
const { pending, criar, criado, confirmacao, erro, etapa, emailPendente, enviando, erroEntrega, pedirCodigo, confirmarCodigo, ligarResumo } = useAlertaPrecoTeto(papel, () => props.alvo, bloco)
const emailAlerta = ref('')
const codigo = ref('')
const entrega = computed(() => criado.value?.entrega ?? null)
// O alerta deste papel foi criado nesta visita: a confirmação fica. Se o alvo
// da calculadora já é outro (slider mexido, ou a volta do login recalculou),
// aparece também a troca para o valor de agora.
const confirmado = computed(() => !!criado.value && criado.value.ticker === papel.value)
const alvoMudou = computed(() => confirmado.value && props.alvo != null && Math.abs(criado.value!.alvo - props.alvo) >= 0.005)
// O erro é do papel em que aconteceu.
watch(papel, () => { erro.value = null })
</script>

<template>
  <div v-if="alvoFmt || confirmado || erro" ref="bloco" class="cct">
    <div class="cct__corpo">
      <template v-if="alvoFmt">
        <p class="cct__titulo">Avise quando {{ papel }} cruzar {{ alvoFmt }}</p>
        <p class="cct__texto">Um e-mail no fim do pregão em que a cotação cruzar o preço teto que você calculou. Grátis, com a sua conta.</p>
      </template>
      <p v-if="confirmado" :class="entrega === 'email' ? 'cct__ok' : 'cct__nota'" role="status">{{ confirmacao }}</p>

      <!-- Sem e-mail confirmado (entrou pelo celular): confirma um aqui. -->
      <template v-if="confirmado && entrega === 'sem-email'">
        <form v-if="etapa === 'email'" class="cct__linha" @submit.prevent="pedirCodigo(emailAlerta)">
          <input v-model="emailAlerta" type="email" required autocomplete="email" inputmode="email" placeholder="seu@email.com" aria-label="Seu e-mail" class="cct__input">
          <button type="submit" class="cct__btn" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar código' }}</button>
        </form>
        <form v-else class="cct__linha" @submit.prevent="confirmarCodigo(codigo)">
          <p class="cct__texto cct__texto--cheio">Mandamos um código para {{ emailPendente }}. Ele vale 10 minutos.</p>
          <input v-model="codigo" type="text" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Código de 6 dígitos" aria-label="Código" class="cct__input">
          <button type="submit" class="cct__btn" :disabled="enviando">{{ enviando ? 'Confirmando…' : 'Confirmar' }}</button>
        </form>
      </template>
      <button v-if="confirmado && entrega === 'desligado'" type="button" class="cct__btn cct__btn--solto" :disabled="enviando" @click="ligarResumo()">
        {{ enviando ? 'Ligando…' : 'Ligar o resumo por e-mail' }}
      </button>
      <p v-if="erroEntrega" class="cct__erro" role="alert">{{ erroEntrega }}</p>
      <p v-if="erro" class="cct__erro" role="alert">{{ erro }}</p>
    </div>

    <button v-if="alvoFmt && (!confirmado || alvoMudou)" type="button" class="cct__btn cct__btn--criar" :disabled="pending" @click="criar()">
      {{ pending ? 'Criando o alerta…' : alvoMudou ? `Trocar o alerta para ${alvoFmt}` : 'Criar alerta' }}
    </button>
  </div>
</template>

<style scoped>
/* mora no cartão escuro da calculadora: tinta clara, um fio em cima e o botão à direita */
.cct {
  display: flex; align-items: center; justify-content: space-between; gap: 14px 32px; min-width: 0;
  margin-bottom: 18px; padding-top: 18px; border-top: 1px solid var(--nu-white-14); color: var(--nu-white);
  scroll-margin-block: 90px 120px;
}
.cct__corpo { min-width: 0; }
.cct__titulo { margin: 0; font-size: 17px; font-weight: var(--nu-w-medio); line-height: 1.35; overflow-wrap: break-word; font-variant-numeric: tabular-nums; }
.cct__texto { margin: 4px 0 0; color: var(--nu-white-75); font-size: 15px; line-height: 1.45; overflow-wrap: break-word; }
.cct__texto--cheio { flex: 1 1 100%; margin: 0; }
.cct__btn {
  flex: none; min-height: 44px; max-width: 100%; padding: 8px 18px; border: 1px solid var(--nu-white-30); border-radius: 9px;
  background: var(--nu-white-14); color: var(--nu-white); font: 550 15px/1.25 var(--nu-font); font-variant-numeric: tabular-nums;
  overflow-wrap: break-word; cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cct__btn:hover { background: var(--nu-white-20); }
.cct__btn:active:not(:disabled) { transform: scale(.98); }
.cct__btn:disabled { opacity: .6; cursor: default; }
.cct__btn--solto { margin-top: 12px; }
.cct__linha { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; max-width: 520px; }
.cct__input {
  flex: 1 1 200px; min-width: 0; min-height: 44px; box-sizing: border-box; padding: 0 14px;
  border: 1px solid var(--nu-white-30); border-radius: 9px; background: var(--nu-white); color: var(--nu-ink);
  font: 500 16px var(--nu-font);
}
.cct__input:focus { outline: 2px solid var(--nu-white); outline-offset: 3px; }
.cct__ok, .cct__nota, .cct__erro { margin: 10px 0 0; font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.45; overflow-wrap: break-word; }
.cct__ok { color: var(--nu-green-soft); }
.cct__erro { color: var(--nu-red-soft); }
@media (max-width: 759px) {
  .cct { flex-direction: column; align-items: stretch; }
  .cct__linha { flex-direction: column; align-items: stretch; }
  .cct__input { flex-basis: auto; width: 100%; }
}
</style>
