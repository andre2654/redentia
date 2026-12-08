<script setup lang="ts">
// O formulário de O mercado da semana sobre fundo azul ou navy: a pílula
// branca com o botão azul, o aviso de consentimento e os passos do
// useNewsletter (anônimo: e-mail → código → conta e inscrição; logado com
// e-mail confirmado: um clique). Saiu da faixa do /guias em 21/10/2026 para
// servir também ao rodapé e ao convite do canto (NuNewsletterConvite).
// APORTOU (11/11/2026): a pílula branca ganha o anel de foco da marca (o campo
// não tinha foco visível) e o botão vai em 700, com a pílula afundando ao apertar.
import type { OrigemNewsletter } from '~/composables/useNewsletter'
import type { FormatoConvite } from '~/utils/newsletter-lugares'

const props = withDefaults(defineProps<{
  placeholder?: string
  cta?: string
  /** de onde veio a inscrição: consent_source do PUT e o evento do GA4 */
  origem?: OrigemNewsletter
  /** bloco do celular ou cartão do computador; só no evento do GA4 */
  formato?: FormatoConvite | null
  /**
   * o fundo em volta (segunda passada, 08/12/2026): escuro (padrão; o rodapé
   * carvão) põe o botão BRANCO, porque o azul é do passo principal da tela ·
   * azul: o botão azul de antes (para um fundo claro em volta da pílula)
   */
  sobre?: 'escuro' | 'azul'
}>(), { placeholder: 'Seu melhor e-mail', cta: 'Assinar', origem: 'bloco', formato: null, sobre: 'escuro' })
const emit = defineEmits<{ assinou: []; jaAssinante: [] }>()

// a sessão que a moldura desenhou (useMoldura): igual no servidor e na hidratação
const { logado: isAuthenticated } = useMoldura()
const nl = useNewsletter(props.origem, props.formato)
const { pronto, emailDaConta, assinante, etapa, emailPendente, enviando, inscricaoEmCurso, erro, confirmacao, legal } = nl
const email = ref('')
const codigo = ref('')
/** isca para robô: gente não vê nem preenche */
const isca = ref('')
// "Você já recebe" é a conta que já estava inscrita, não o resultado deste PUT.
const jaAssina = computed(() => assinante.value && pronto.value && !enviando.value && !inscricaoEmCurso.value && etapa.value === 'email' && !erro.value)

watch(etapa, (v) => {
  if (v === 'ok') emit('assinou')
})
watch(jaAssina, (v) => {
  if (v) emit('jaAssinante')
})
</script>

<template>
  <div class="nnf" :class="{ 'nnf--escuro': props.sobre === 'escuro' }">
    <p v-if="etapa === 'ok'" class="nnf__ok" role="status">{{ confirmacao }}</p>
    <p v-else-if="jaAssina" class="nnf__ok" role="status">Você já recebe O mercado da semana{{ emailDaConta ? ` em ${emailDaConta}` : '' }}, toda sexta.</p>
    <template v-else-if="isAuthenticated && !pronto" />

    <template v-else-if="isAuthenticated && emailDaConta && etapa === 'email'">
      <div class="nnf__pill">
        <span class="nnf__conta">{{ emailDaConta }}</span>
        <button type="button" class="nnf__cta" :disabled="enviando" @click="nl.assinarComConta()">{{ enviando ? 'Assinando…' : cta }}</button>
      </div>
      <p class="nnf__legal">{{ legal }} <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>.</p>
    </template>

    <form v-else-if="etapa === 'email'" @submit.prevent="nl.pedirCodigo(email, isca)">
      <div class="nnf__pill">
        <input v-model="email" type="email" required :placeholder="placeholder" class="nnf__input" autocomplete="email" inputmode="email" aria-label="Seu e-mail">
        <button type="submit" class="nnf__cta" :disabled="enviando">{{ enviando ? 'Enviando…' : cta }}</button>
      </div>
      <input v-model="isca" type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="nnf__isca">
      <p class="nnf__legal">{{ legal }} <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>.</p>
    </form>

    <form v-else @submit.prevent="nl.confirmarCodigo(codigo)">
      <p class="nnf__passo">Mandamos um código para {{ emailPendente }}. Ele vale 10 minutos.</p>
      <div class="nnf__pill">
        <input v-model="codigo" type="text" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Código de 6 dígitos" aria-label="Código" class="nnf__input">
        <button type="submit" class="nnf__cta" :disabled="enviando">{{ enviando ? 'Confirmando…' : 'Confirmar' }}</button>
      </div>
      <button type="button" class="nnf__trocar" @click="nl.trocarEmail()">Trocar o e-mail</button>
    </form>
    <p v-if="erro" class="nnf__erro" role="alert">{{ erro }}</p>
  </div>
</template>

<style scoped>
.nnf { position: relative; }
.nnf__pill {
  display: flex; gap: 10px; background: var(--nu-white);
  border-radius: var(--nu-r-pill); padding: 7px 7px 7px 24px; align-items: center; min-height: 58px;
  transition: box-shadow .2s;
}
.nnf__pill:focus-within { box-shadow: 0 0 0 3px var(--nu-blue-on-dark); }
.nnf__input {
  flex: 1; min-width: 0; background: transparent; border: none; outline: none;
  color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: 500; padding: 10px 0;
}
.nnf__conta {
  flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: 500; padding: 10px 0;
}
/* o botão do canvas (identidade nova, 07/12/2026): o degradê cobalto e a sombra azul */
.nnf__cta {
  background: var(--nu-botao-azul); color: var(--nu-white); border: none; box-shadow: var(--nu-botao-sombra-p);
  border-radius: var(--nu-r-pill); min-height: 44px; padding: 0 24px; font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio);
  cursor: pointer; white-space: nowrap; transition: background var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.nnf__cta:hover { background: var(--nu-botao-azul-hover); }
/* sobre o carvão: a pílula vira o campo escuro com o fio do chip, e o botão é BRANCO
   (o azul fica para o passo principal da tela) */
.nnf--escuro .nnf__pill { background: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-dark-chip-line); }
.nnf--escuro .nnf__pill:focus-within { box-shadow: inset 0 0 0 1px var(--nu-dark-chip-line), 0 0 0 3px var(--nu-blue-on-dark); }
.nnf--escuro .nnf__input, .nnf--escuro .nnf__conta { color: var(--nu-creme); }
.nnf--escuro .nnf__input::placeholder { color: var(--nu-on-dark-2); opacity: 1; }
.nnf--escuro .nnf__cta { background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-botao-sombra-branco); }
.nnf--escuro .nnf__cta:hover { background: var(--nu-creme); }
.nnf__cta:active { transform: scale(.98); }
.nnf__cta:disabled { opacity: .6; cursor: default; }
.nnf__legal { margin: 12px 0 0; color: var(--nu-cream-text-70); font-size: var(--nu-fs-xs); font-weight: 500; line-height: 1.5; }
.nnf__legal a { color: inherit; text-decoration: underline; }
.nnf__passo { margin: 0 0 12px; color: var(--nu-cream-text); font-size: var(--nu-fs-md); font-weight: 500; }
.nnf__ok { margin: 0; color: var(--nu-cream-text); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); line-height: 1.45; }
.nnf__erro { margin: 12px 0 0; color: var(--nu-white); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.nnf__trocar {
  margin: 10px 0 0; padding: 0; background: none; border: none; cursor: pointer;
  color: var(--nu-cream-text-70); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); text-decoration: underline;
}
.nnf__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
</style>
