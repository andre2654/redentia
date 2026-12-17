<script setup lang="ts">
import type { EntitlementsApi } from '~/types/assinatura'
import { DIAS_GRATIS, PRECO_MENSAL, oQueFaltaNoTitular } from '~/utils/assinatura'
import { linkDoWhatsapp } from '~/utils/converse'

definePageMeta({ layout: false })
useHead({ title: 'Assinatura da Aportou', meta: [{ name: 'robots', content: 'noindex,nofollow' }, { name: 'referrer', content: 'no-referrer' }] })
const { token, user } = useAuthState()
const { iniciar, executar, ocupado, falha, mensagem, podeRepetir, revisar, concluir } = usePassagemWhatsapp('/checkout-whatsapp')
const assinatura = useAssinatura()
const quiz = useQuizAssinatura()
const { situacao, abrindo, abrindoPortal, erro, erroPortal, primeiraAssinatura } = assinatura
const pronto = ref(false)
const validado = ref(false)
const emDados = ref(false)
const novo = linkDoWhatsapp(undefined, 'Quero assinar')!
const ativo = computed(() => ['ativa', 'teste'].includes(situacao.value))
const precisaConfirmarTeste = computed(() => primeiraAssinatura.value && (
  assinatura.ent.value?.trial_disponivel !== true || assinatura.ent.value.precisa_cpf !== false || assinatura.ent.value.precisa_email !== false
))
const pendente = computed(() => ['pendente', 'atrasada'].includes(situacao.value))
const espera = computed(() => ocupado.value || abrindo.value || abrindoPortal.value)
const precisaDeDados = computed(() => {
  const falta = oQueFaltaNoTitular(assinatura.ent.value, user.value?.email)
  return falta.cpf || falta.email || falta.celular
})

async function preparar(sessao: string, _: string, signal: AbortSignal) {
  const ent = await $fetch<EntitlementsApi>('/api/backend/me/entitlements', {
    headers: { Authorization: 'Bearer ' + sessao }, signal, retry: 0, timeout: 12000,
  })
  if (signal.aborted || token.value !== sessao) return
  if (typeof ent?.has_active_subscription !== 'boolean') throw new Error('Plano indisponível')
  assinatura.ent.value = ent
  assinatura.carregado.value = true
  erro.value = erroPortal.value = assinatura.codigoErro.value = null
  pronto.value = true
}
iniciar(preparar)

async function continuar() {
  if (espera.value || !pronto.value || falha.value) return
  if (ativo.value) return navigateTo('/carteira')
  if (pendente.value) return assinatura.gerenciar()
  // A chave é consumida uma vez. Reabrir o formulário ou repetir uma
  // tentativa de checkout não pode revalidar uma chave já utilizada.
  if (!validado.value) {
    await executar(async (sessao, id, signal) => {
      const r = await $fetch<{ ok: boolean }>('/api/backend/billing/whatsapp', {
        method: 'POST', headers: { Authorization: 'Bearer ' + sessao }, body: { id }, signal, timeout: 15000,
      })
      if (r?.ok !== true) throw new Error('Validação pendente')
      concluir()
      if (sessao === token.value && !signal.aborted) validado.value = true
    })
  }
  if (!validado.value) return
  const abrirDados = precisaDeDados.value || emDados.value
  if (!abrirDados) {
    const resultado = await assinatura.comecar()
    if (resultado !== 'dados') return
  }
  if (token.value) {
    emDados.value = true
    quiz.abrirNosDados('continuar')
  }
}

const titulo = computed(() => {
  if (falha.value) return podeRepetir.value ? 'Vamos tentar de novo?' : 'Não foi possível abrir o link'
  if (!pronto.value) return 'Conferindo sua assinatura'
  if (ativo.value) return 'Sua assinatura já está ativa'
  if (pendente.value) return 'Atualize o pagamento'
  if (precisaConfirmarTeste.value) return 'Sua assinatura Aportou'
  return primeiraAssinatura.value ? `Experimente por ${DIAS_GRATIS} dias grátis` : 'Retome sua assinatura'
})
const texto = computed(() => {
  if (mensagem.value) return mensagem.value
  if (!pronto.value) return 'Estamos verificando o plano da sua conta.'
  if (ativo.value) return 'Você já tem acesso à carteira. Não precisa assinar de novo.'
  if (pendente.value) return 'Há uma cobrança pendente. Confira os dados de pagamento da sua assinatura atual.'
  return 'Veja seus investimentos juntos e tire dúvidas sobre a sua carteira pelo WhatsApp.'
})
</script>

<template>
  <WhatsappPassagem :inert="quiz.aberto.value" etapa="WhatsApp · Assinatura" :titulo="titulo" :texto="texto" :ocupado="espera" :erro="!!falha" :feito="pronto && ativo">
    <NuBotaoSeta v-if="podeRepetir" variante="carvao" largo @click="pronto ? revisar() : executar(preparar)">{{ pronto ? 'Revisar assinatura' : 'Tentar novamente' }}</NuBotaoSeta>
    <NuBotaoSeta v-else-if="falha" variante="carvao" largo :href="novo" rel="noreferrer">Pedir outro link</NuBotaoSeta>
    <template v-else-if="pronto">
      <div v-if="!pendente && !ativo" class="plano">
        <div v-if="precisaConfirmarTeste"><span>Teste grátis</span><strong>{{ DIAS_GRATIS }} dias, se elegível</strong></div>
        <div v-else-if="primeiraAssinatura"><span>Hoje</span><strong>R$ 0,00</strong></div>
        <div><span>{{ primeiraAssinatura && !precisaConfirmarTeste ? 'Depois do teste' : 'Mensalidade' }}</span><strong>{{ PRECO_MENSAL }}/mês</strong></div>
        <p v-if="precisaConfirmarTeste">Confirmamos o direito ao teste com seu CPF e e-mail. Se já usou o benefício, a cobrança começa ao assinar.</p>
        <p>Cartão necessário. Renovação mensal automática. {{ primeiraAssinatura && !precisaConfirmarTeste ? 'Cancele antes do fim do teste para evitar a cobrança.' : 'Cancele quando quiser.' }}</p>
      </div>
      <p v-if="(erro || erroPortal) && !quiz.aberto.value" class="erro" role="alert">{{ erro || erroPortal }}</p>
      <NuBotaoSeta variante="carvao" largo :loading="espera" @click="continuar">
        {{ espera ? 'Aguarde…' : ativo ? 'Ver minha carteira' : pendente ? 'Gerenciar pagamento' : precisaDeDados || emDados ? 'Conferir meus dados' : 'Ir para o pagamento' }}
      </NuBotaoSeta>
    </template>
  </WhatsappPassagem>
  <AssinaturaQuiz />
</template>

<style scoped>
.plano { border-top:1px solid var(--nu-line); padding:18px 0 24px; }
.plano div { display:flex; align-items:baseline; justify-content:space-between; gap:12px; }
.plano div + div { margin-top:6px; }
.plano strong { font-variant-numeric:tabular-nums; font-weight:600; white-space:nowrap; }
.plano p { margin:12px 0 0; font-size:14px; color:var(--nu-hn-cinza-2); }
.erro { font-size:15px; color:var(--nu-red-text); }
</style>
