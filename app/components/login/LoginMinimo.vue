<script setup lang="ts">
import type { PortaLogin } from '~/types/loginPorta'
import { DIAS_GRATIS, PRECO_MENSAL, TEXTO_ACEITE_WHATSAPP } from '~/utils/assinatura'

const props = defineProps<{ porta: PortaLogin }>()
const p = props.porta
const amostraMarcas = import.meta.dev && useRoute().query['entrar-marcas'] === '1'
const temMarcas = !!(useGoogleAuth().clientId || useAppleAuth().clientId || amostraMarcas)
// Google e Apple primeiro, como era até 17/12/2026: no computador é um clique, sem
// esperar código. O campo continua antes delas no celular, onde ele e o botão cabem
// acima do teclado, e para quem veio do WhatsApp, que precisa da conta daquele número.
const campoAntes = p.confirmarWhatsApp || p.checkoutWhatsApp
const ocupado = computed(() => p.sending || p.googleSubmitting)
const contato = computed({
  get: () => p.isPhone ? p.phone : p.email,
  set: (valor: string) => {
    p.identifierError = p.googleError = null
    if (p.isPhone) p.phone = valor
    else p.email = valor
  },
})
const campo = ref<{ focar: () => void }>()
const bloco = ref<HTMLElement | null>(null)
useCampoAVista(bloco)

function trocarCanal(canal: 'whatsapp' | 'email') {
  if ((canal === 'whatsapp') !== p.isPhone) p.toggleMethod()
  nextTick(() => campo.value?.focar())
}
function editar() {
  p.backToIdentifier()
  nextTick(() => campo.value?.focar())
}
async function enviar() {
  await p.submitIdentifier()
  if (p.identifierError) campo.value?.focar()
}
</script>

<template>
  <div class="lmi" :class="{ 'lmi--codigo': p.step === 'pin' }">
    <header class="lmi__topo">
      <NuTopoMarca :tamanho="28" />
      <NuxtLink to="/institucional/contact">Ajuda <HomeNovaSeta /></NuxtLink>
    </header>

    <main class="lmi__coluna" :class="{ 'lmi__coluna--campo-antes': campoAntes }">
      <AssinaturaJornada v-if="p.vemDaAssinatura" :passo="1" compacto />
      <template v-if="p.step === 'identifier'">
        <div :key="p.mode" class="lmi__entrada" aria-live="polite">
          <h1>{{ p.confirmarWhatsApp ? 'Entre para confirmar seu WhatsApp' : p.checkoutWhatsApp ? 'Entre para assinar' : p.titulo }}</h1>
          <p v-if="p.confirmarWhatsApp">Use o e-mail da sua conta Aportou. Você vai confirmar o número na próxima tela.</p>
          <p v-else-if="p.checkoutWhatsApp">Use a conta vinculada ao número que recebeu o link de pagamento.</p>
          <p v-else>{{ p.isCad ? 'Salve simulações e acompanhe seus ativos.' : temMarcas ? 'Com o Google, a Apple ou um código. Sem senha.' : 'Receba um código de acesso, sem senha.' }}</p>
        </div>
        <div v-if="temMarcas" class="lmi__marcas">
          <LoginGoogleButton :disabled="ocupado" @credential="p.onGoogleCredential" @error="p.googleError = $event" />
          <LoginAppleButton tom="contorno" :disabled="ocupado" @credential="p.onAppleCredential" @error="p.googleError = $event" />
          <p v-if="p.googleSubmitting" role="status">{{ p.socialEntrando === 'apple' ? 'Entrando com a Apple…' : 'Entrando com o Google…' }}</p>
          <p v-else-if="p.googleError" class="lmi__erro" role="alert">{{ p.googleError }}</p>
        </div>
        <p v-if="temMarcas" class="lmi__ou">ou</p>
        <p v-if="p.whatsappDown" class="lmi__aviso" role="status">{{ p.whatsappNotice }}</p>
        <LoginCanais v-else-if="!p.confirmarWhatsApp" :model-value="p.isPhone ? 'whatsapp' : 'email'" :disabled="ocupado" @update:model-value="trocarCanal" />
        <form ref="bloco" novalidate @submit.prevent="enviar">
          <LoginContato id="lmi-campo" ref="campo" v-model="contato" :celular="p.isPhone" :disabled="ocupado"
            :erro="!!p.identifierError" :aria-describedby="p.identifierError ? 'lmi-erro' : p.isPhone ? 'lmi-canal' : undefined" />
          <p v-if="p.identifierError" id="lmi-erro" class="lmi__erro" role="alert">{{ p.identifierError }}</p>
          <p v-if="p.isPhone" class="lmi__aviso" id="lmi-canal">{{ TEXTO_ACEITE_WHATSAPP }}</p>
          <NuBotaoSeta type="submit" variante="carvao" largo :disabled="p.googleSubmitting" :loading="p.sending">{{ p.mainCta }}</NuBotaoSeta>
        </form>
        <p v-if="!p.confirmarWhatsApp" class="lmi__modo">{{ p.altLabel }} <button type="button" :disabled="ocupado" @click="p.toggleMode()">{{ p.altCta }}</button></p>
        <p v-if="p.isCad" class="lmi__plano">Carteira conectada e IA exigem assinatura. {{ DIAS_GRATIS }} dias grátis, depois {{ PRECO_MENSAL }}/mês.</p>
      </template>
      <template v-else>
        <div class="lmi__entrada">
          <h1>Digite o código</h1>
          <p>{{ p.isPhone ? 'Enviado pelo WhatsApp para' : 'Enviado por e-mail para' }} <strong>{{ contato.trim() }}</strong></p>
        </div>
        <div ref="bloco" class="lmi__pin">
          <LoginCodigo :key="p.resending ? 'reenviando' : 'ativo'" :verifying="p.verifying || p.resending" :error="p.pinError" @editar="p.pinError = null" @submit="p.verifyPin" />
          <p role="status" :class="{ lmi__erro: p.pinError }">
            {{ p.pinError || (p.verifying ? 'Confirmando…' : p.resending ? 'Reenviando…' : 'O código vale por ' + (p.isPhone ? 5 : 10) + ' minutos.') }}
          </p>
          <LoginReenvio class="lmi__acoes" :espera="p.resendIn" :ocupado="p.verifying || p.resending" :celular="p.isPhone" @trocar="editar" @reenviar="p.resendPin()" />
        </div>
      </template>
    </main>

    <LoginExemplo class="lmi__exemplo" />
    <footer class="lmi__pe">
      <span>{{ MARCA.assinatura }}</span>
      <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>
      <NuxtLink to="/institucional/terms">Termos de uso</NuxtLink>
    </footer>
  </div>
</template>

<style scoped>
.lmi {
  min-height: 100svh; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto 1fr auto;
  padding: 16px 16px 16px 0; background: var(--nu-hn-papel); color: var(--nu-hn-tinta); font: 400 16px/1.45 var(--nu-font);
}
.lmi__exemplo { grid-area: 1/2/4/3; }
.lmi__topo, .lmi__pe { margin-inline: clamp(32px, 5vw, 88px); display: flex; align-items: center; gap: 22px; }
.lmi__topo { padding: 10px 0; justify-content: space-between; }
.lmi a { color: inherit; text-decoration: none; display: inline-flex; align-items: center; min-height: 44px; }
.lmi__topo a:last-child { font-size: 14px; font-weight: 500; gap: 5px; }
.lmi__topo .hn-seta { transform: rotate(-45deg); }
.lmi__pe { color: var(--nu-hn-cinza); font-size: 13px; padding: 6px 0; }
.lmi__pe span { margin-right: auto; }
.lmi__coluna { width: min(100% - 72px, 410px); margin: auto; padding: 36px 0; display: flex; flex-direction: column; }
.lmi__coluna p { margin: 0; }
.lmi__entrada { margin-bottom: 26px; }
.lmi__entrada h1 { margin: 0; font: 300 clamp(44px, 4.25vw, 56px)/1.03 var(--nu-hn-serifa); letter-spacing: -.04em; }
.lmi__entrada p { margin-top: 10px; color: var(--nu-hn-cinza-2); overflow-wrap: anywhere; }
.lmi__entrada strong { display: block; color: var(--nu-hn-tinta); font-weight: 600; }
.lmi__coluna form { display: grid; gap: 16px; margin-top: 22px; }
.lmi__coluna form :deep(.nbs) { border-radius: 8px; }
.lmi__modo button { border: 0; }
.lmi__modo button { padding: 0; background: none; color: var(--nu-blue-text); font: 600 15px var(--nu-font); cursor: pointer; min-height: 44px; }
.lmi__modo button:disabled { color: var(--nu-hn-cinza); cursor: default; font-weight: 400; font-variant-numeric: tabular-nums; }
.lmi a:hover, .lmi__modo button:enabled:hover { text-decoration: underline; text-underline-offset: 4px; }
.lmi :is(button,a):focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 3px; }
.lmi__coluna .lmi__modo { margin-top: 14px; text-align: center; font-size: 15px; }
.lmi__modo button { margin-left: 3px; }
.lmi__coluna .lmi__plano { margin: 8px auto 0; max-width: 340px; font-size: 13px; text-align: center; text-wrap: balance; color: var(--nu-hn-cinza); }
.lmi__aviso { font-size: 14px; color: var(--nu-hn-cinza-2); }
.lmi__marcas { display: grid; gap: 10px; text-align: center; font-size: 14px; }
.lmi__coluna .lmi__ou { display: flex; gap: 14px; align-items: center; margin: 18px 0; font-size: 14px; color: var(--nu-hn-cinza); }
.lmi__ou::before, .lmi__ou::after { content: ''; height: 1px; background: var(--nu-line); flex: 1; }
/* o campo antes das marcas: a ordem é a do celular (abaixo), em qualquer largura */
.lmi__coluna--campo-antes .lmi__ou { order: 1; }
.lmi__coluna--campo-antes .lmi__marcas { order: 2; }
.lmi__coluna--campo-antes :is(.lmi__modo, .lmi__plano) { order: 3; }
.lmi__pin { color: var(--nu-hn-cinza-2); font-size: 15px; }
.lmi__pin p { margin-top: 14px; }
.lmi__acoes { margin-top: 16px; }
.lmi__erro { color: var(--nu-red-text); font-size: 14px; }
@media (max-width: 899px) {
  .lmi { padding: 16px clamp(18px, 5vw, 40px) max(8px, env(safe-area-inset-bottom)); grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr auto auto; }
  .lmi__topo, .lmi__pe { padding: 0; margin: 0; gap: 14px; }
  .lmi__coluna { width: min(100%, 410px); }
  .lmi__ou { order: 1; }
  .lmi__marcas { order: 2; }
  .lmi__modo, .lmi__plano { order: 3; }
  .lmi__entrada h1 { font-size: clamp(38px, 11.5vw, 50px); }
  .lmi__exemplo { grid-area: auto; justify-self: center; }
  .lmi--codigo .lmi__exemplo { display: none; }
  .lmi__pe { justify-content: center; font-size: 12px; flex-wrap: wrap; row-gap: 0; margin-top: 12px; }
  .lmi__pe span { margin: 0; }
}
@media (max-width: 375px), (max-height: 740px) {
  .lmi__coluna { padding: 22px 0; }
  .lmi__entrada { margin-bottom: 18px; }
  .lmi__coluna form { margin-top: 16px; }
  .lmi__coluna .lmi__modo, .lmi__modo button { font-size: 14px; }
  .lmi__coluna .lmi__modo { margin-top: 8px; }
}
@media (max-width: 375px) {
  .lmi__pe span { flex-basis: 100%; text-align: center; }
}
@media (prefers-reduced-motion: no-preference) {
  .lmi__entrada, .lmi__pin { animation: chegar .28s var(--nu-ease-saida) backwards; }
  @keyframes chegar { from { opacity: 0; transform: translateY(6px); } }
}
</style>
