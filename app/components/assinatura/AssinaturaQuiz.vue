<script setup lang="ts">
// O quiz do "Conectar carteira" (pedido do dono, 31/10/2026): seis perguntas
// rápidas, uma por tela, dois respiros (o aviso de exemplo e os 2.000
// cenários se desenhando), a montagem do plano e o resultado, que termina no
// preço de lançamento e, para quem ainda não tem CPF na conta, nos dados do
// titular (CPF e WhatsApp) antes do pagamento (login,
// Checkout da Stripe). As regras e as frases estão em utils/quizAssinatura.
//
// Gestos: escolha única avança sozinha (com um respiro de 0,22 s para o toque
// aparecer); escolha múltipla tem "Continuar". Voltar no canto, Esc fecha.
// No celular ocupa a tela; no computador, um cartão no meio.
// Acessibilidade do NuDayModal: useModalA11y (Tab preso + foco devolvido).
// Robustez (11/11/2026): o véu do contrato (--nu-veu), o cartão que sobe em
// --nu-dur-lenta e sai mais rápido; a barra de progresso é um fio de 4px que
// anda na curva de troca; o passo que sai some rápido e o que entra desliza
// 16px; as opções sobem 2px com a sombra de cartão no hover; os campos têm o
// hover e o anel que aperta; os links são NuLinkSeta e o selo da oferta, NuSelo.
import type { AppleCredencial } from '~/composables/useAppleAuth'
import { TEXTO_ACEITE_WHATSAPP, DIAS_GRATIS, emailValido, oQueFaltaNoTitular, PRECO_MENSAL, cpfValido, dataDaPrimeiraCobranca, formatarCelular, formatarCpf, normalizarCelular } from '~/utils/assinatura'
import { INSTITUICOES } from '~/content/instituicoes'
import {
  passosDoQuiz,
  alternarBanco,
  fraseDosAvisos,
  fraseDosCenarios,
  guardarBancosDoQuiz,
  resultadoDoQuiz,
  tituloDoResultado,
  type Opcao,
  type Pergunta,
  type Respostas,
} from '~/utils/quizAssinatura'

const { aberto, direto, montado, fechar, evento } = useQuizAssinatura()
const assinatura = useAssinatura()
const { erro, primeiraAssinatura, abrindo } = assinatura

// os dados do titular (01/11/2026; e-mail e celular obrigatórios em 02/11/2026):
// toda assinatura termina com e-mail real, celular e CPF. O passo pede só o que
// falta: quem entrou pelo celular dá o e-mail; quem entrou pelo e-mail dá o
// celular; o "Ocultar meu e-mail" da Apple dá um e-mail de verdade. O aceite do
// WhatsApp continua à parte, numa caixa desmarcada. Desde 15/11/2026 a caixa é
// obrigatória: fica colada ao celular e, desmarcada, segura o "continuar" com a
// frase ao lado dela (o gesto continua sendo da pessoa; o texto e a versão são os
// de App\Services\WhatsAppConsent).
const pedirDados = ref(false)
const cpf = ref('')
const celular = ref('')
const emailReal = ref('')
// o "sim" do WhatsApp é um gesto: a caixa começa desmarcada (LGPD)
const aceiteWhatsapp = ref(false)
const erroAceite = ref<string | null>(null)
const caixaAceite = ref<HTMLInputElement | null>(null)
watch(aceiteWhatsapp, (marcado) => { if (marcado) erroAceite.value = null })
/** no pré-lançamento (aportou.com.br antes da troca) o aceite do WhatsApp não é oferecido: o backend de produção ainda
 *  carimba a versão antiga do texto (nuxt.config, preLancamento) */
const preLancamento = useRuntimeConfig().public.preLancamento as unknown
const semAceiteWhatsapp = preLancamento === true || preLancamento === 'true'
const erroDados = ref<string | null>(null)
const { user: usuario } = useAuthState()
const falta = computed(() => oQueFaltaNoTitular(assinatura.ent.value, usuario.value?.email))
const precisaDosDados = computed(() => falta.value.cpf || falta.value.email || falta.value.celular)
const dadosProntos = computed(() =>
  (!falta.value.cpf || cpf.value.replace(/\D/g, '').length === 11)
  && (!falta.value.email || emailReal.value.trim().length > 3)
  && (!falta.value.celular || celular.value.replace(/\D/g, '').length >= 10))
const subDosDados = computed(() => {
  if (falta.value.relay) return 'O seu e-mail da Apple fica oculto. Diga para onde mandamos os recibos e os avisos, e o seu WhatsApp.'
  if (falta.value.email && falta.value.cpf) return 'O CPF confirma que o teste grátis é seu. O e-mail é por onde chegam os recibos e os avisos.'
  if (falta.value.cpf) return 'O CPF confirma que o teste grátis é seu. O WhatsApp é por onde a Aportou te avisa.'
  return 'Só confirmar como falamos com você.'
})
/**
 * O checkout recusou (03/12/2026): o código curto vai para o funil do quiz
 * (quiz_checkout_recusado, `nome` = cpf_invalido, celular_em_uso, http_500…),
 * para a leitura do funil separar quem desistiu de quem bateu num erro.
 */
function registrarRecusa() {
  const codigo = assinatura.codigoErro.value
  if (codigo) evento('quiz_checkout_recusado', { nome: codigo })
}
async function irParaPagamento() {
  evento('quiz_oferta')
  erroDados.value = null
  if (precisaDosDados.value) {
    pedirDados.value = true
    evento('quiz_dados_aberto')
    return
  }
  const r = await assinatura.comecar()
  registrarRecusa()
  if (r === 'dados') pedirDados.value = true
}
async function enviarDados() {
  erroDados.value = null
  erroAceite.value = null
  if (falta.value.cpf && !cpfValido(cpf.value)) {
    erroDados.value = 'Confira o CPF: os números não batem.'
    return
  }
  if (falta.value.email && !emailValido(emailReal.value)) {
    erroDados.value = 'Confira o e-mail: ele parece incompleto.'
    return
  }
  const cel = celular.value.trim() ? normalizarCelular(celular.value) : null
  if ((falta.value.celular || celular.value.trim()) && !cel) {
    erroDados.value = 'Confira o celular, com o DDD: (11) 98765-4321.'
    return
  }
  // o aceite é obrigatório onde a caixa existe: sem ele o passo não segue
  if (!semAceiteWhatsapp && !aceiteWhatsapp.value) {
    erroAceite.value = 'Marque para receber a Aportou no WhatsApp.'
    caixaAceite.value?.focus()
    // quantos param na caixa do WhatsApp (03/12/2026): o funil mostra se ela é a parede
    evento('quiz_dados_sem_aceite')
    return
  }
  evento('quiz_dados_enviados', { whatsapp: aceiteWhatsapp.value, email: falta.value.email, celular: falta.value.celular })
  await assinatura.comecar({
    ...(falta.value.cpf ? { cpf: cpf.value.replace(/\D/g, '') } : {}),
    ...(falta.value.email ? { email: emailReal.value.trim().toLowerCase() } : {}),
    ...(cel ? { celular: cel } : {}),
    whatsapp_opt_in: !semAceiteWhatsapp && aceiteWhatsapp.value,
  })
  registrarRecusa()
}
onMounted(() => { montado.value = true })
onBeforeUnmount(() => { montado.value = false })
const { displayName, isAuthenticated } = useAuthState()
// sem conta, o e-mail vem antes do resultado (passosDoQuiz); a conta nasce aqui
// mesmo, com o código de 6 números (o mesmo cadastro da folha e do /login)
const comConta = ref(false)
const PASSOS_ = computed(() => passosDoQuiz(comConta.value))
const cad = useCadastroInline()
const email = ref('')
const codigo = ref('')
const isca = ref('')
// de onde veio o erro da conta: só o do e-mail pinta o campo de vermelho
const erroDoSocial = ref(false)
const campoComErro = computed(() => !!cad.erro.value && !erroDoSocial.value)

const indice = ref(0)
const respostas = ref<Respostas>({})
const indo = ref<'frente' | 'tras'>('frente')
const passo = computed(() => PASSOS_.value[indice.value]!)
const totalPerguntas = PASSOS_.value.filter((p) => p.tipo === 'pergunta').length
// a barra: quantas perguntas já ficaram para trás (os respiros não contam)
const feitas = computed(() => PASSOS_.value.slice(0, indice.value).filter((p) => p.tipo === 'pergunta').length)
const progresso = computed(() => (passo.value.tipo === 'resultado' ? 1 : passo.value.tipo === 'montando' ? 0.96 : passo.value.tipo === 'conta' ? 0.9 : feitas.value / totalPerguntas))

const instituicao = (slug: string) => INSTITUICOES.find((i) => i.slug === slug)
const nomeDoBanco = (slug: string) => instituicao(slug)?.name ?? slug

const cardRef = ref<HTMLElement | null>(null)
useModalA11y(cardRef, aberto)
const tituloId = useId()

function marcados(p: Pergunta): string[] {
  return respostas.value[p.id] ?? []
}
let atraso: ReturnType<typeof setTimeout> | null = null
function escolher(p: Pergunta, o: Opcao) {
  if (p.multipla) {
    const atual = marcados(p)
    respostas.value = {
      ...respostas.value,
      [p.id]: p.forma === 'bancos' ? alternarBanco(atual, o.id) : atual.includes(o.id) ? atual.filter((x) => x !== o.id) : [...atual, o.id],
    }
    return
  }
  respostas.value = { ...respostas.value, [p.id]: [o.id] }
  if (atraso) clearTimeout(atraso)
  atraso = setTimeout(avancar, 220)
}

function avancar() {
  if (indice.value >= PASSOS_.value.length - 1) return
  indo.value = 'frente'
  indice.value++
  const p = passo.value
  evento('quiz_passo', { passo: indice.value, nome: p.tipo === 'pergunta' ? p.pergunta.id : p.tipo === 'respiro' ? p.id : p.tipo }, respostas.value)
  if (p.tipo === 'resultado') {
    evento('quiz_resultado', {}, respostas.value)
    // a carteira vazia começa pelos bancos que a pessoa contou aqui
    guardarBancosDoQuiz(respostas.value.bancos)
  }
}
function voltar() {
  // nos dados, voltar é voltar ao plano (quem abriu direto nos dados fecha)
  if (pedirDados.value) {
    if (direto.value === 'dados') return fechar()
    pedirDados.value = false
    return
  }
  if (indice.value === 0) return
  indo.value = 'tras'
  indice.value--
  // a montagem não tem volta, e a conta já feita também não: pula até a última pergunta
  while (indice.value > 0 && (passo.value.tipo === 'montando' || (passo.value.tipo === 'conta' && isAuthenticated.value))) indice.value--
}
const podeVoltar = computed(() => pedirDados.value || (indice.value > 0 && passo.value.tipo !== 'montando'))

// o passo da conta: o e-mail, o código e, confirmado, o resultado
async function pedirCodigo() {
  erroDoSocial.value = false
  if (await cad.pedirCodigo(email.value, '/assinar', isca.value)) {
    codigo.value = ''
    evento('quiz_conta_codigo')
  }
}
/**
 * A conta acabou de abrir no quiz (03/12/2026): o snapshot da assinatura foi
 * lido deslogado (ent null), então o passo dos dados pedia o CPF a quem já tem
 * e prometia 3 dias grátis a quem já usou. Relê agora, durante a montagem do
 * plano; se não voltar a tempo, segue como antes (o checkout confere).
 */
function releAssinatura() {
  void assinatura.carregar(true)
}
async function confirmarCodigo() {
  const feito = await cad.confirmar(codigo.value)
  if (!feito) return
  evento('quiz_conta_feita', { nova: feito.novaConta })
  releAssinatura()
  avancar()
}
const socialNoQuiz = !!(useGoogleAuth().clientId || useAppleAuth().clientId)
// Apple ou Google: a conta nasce sem sair do quiz e sem esperar o código
async function entrarSocial(provedor: 'google' | 'apple', credencial: string | AppleCredencial) {
  erroDoSocial.value = true
  const feito = await cad.entrarSocial(provedor, credencial)
  if (!feito) return
  evento('quiz_conta_feita', { nova: feito.novaConta, via: provedor })
  releAssinatura()
  avancar()
}

// a montagem: as quatro linhas se acendem e o resultado entra sozinho. Nada é
// calculado aqui, então as linhas não fingem trabalho: são o plano anotado a
// partir das respostas, o que a Aportou vai fazer depois de conectar.
const linhasDaMontagem = computed(() => {
  const bancos = (respostas.value.bancos ?? []).filter((b) => b !== 'nenhum' && b !== 'outro').map(nomeDoBanco)
  const preocupa = respostas.value.preocupa ?? []
  return [
    bancos.length ? `Ler ${bancos.length > 2 ? `${bancos.slice(0, 2).join(', ')} e mais ${bancos.length - 2}` : bancos.join(' e ')} pelo Open Finance` : 'Começar a carteira com você',
    'Testar a carteira em 2.000 cenários',
    preocupa.includes('queda') ? 'Avisar numa queda forte' : 'Avisar só quando importar',
    'Mandar o resumo do pregão, todo dia útil',
  ]
})
const acesas = ref(0)
let relogio: ReturnType<typeof setInterval> | null = null
watch(() => passo.value.tipo, (tipo) => {
  if (relogio) clearInterval(relogio)
  if (tipo !== 'montando') return
  acesas.value = 0
  const reduzido = import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  relogio = setInterval(() => {
    acesas.value++
    if (acesas.value > linhasDaMontagem.value.length) {
      if (relogio) clearInterval(relogio)
      avancar()
    }
  }, reduzido ? 180 : 620)
})

const avisos = computed(() => fraseDosAvisos(respostas.value))
const cenarios = computed(() => fraseDosCenarios(respostas.value))
const itens = computed(() => resultadoDoQuiz(respostas.value, nomeDoBanco))
const titulo = computed(() => tituloDoResultado(respostas.value, displayName.value))
const primeira = dataDaPrimeiraCobranca()

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') fechar()
}
watch(aberto, (open) => {
  if (import.meta.server) return
  document.documentElement.style.overflow = open ? 'hidden' : ''
  if (open) {
    comConta.value = !isAuthenticated.value
    cad.trocarContato()
    pedirDados.value = direto.value === 'dados'
    erroDados.value = null
    erroAceite.value = null
    aceiteWhatsapp.value = false
    indice.value = direto.value === 'dados' ? PASSOS_.value.length - 1 : 0
    respostas.value = {}
    indo.value = 'frente'
    document.addEventListener('keydown', onKey)
  }
  else {
    document.removeEventListener('keydown', onKey)
    if (relogio) clearInterval(relogio)
  }
})
onBeforeUnmount(() => {
  if (import.meta.server) return
  document.removeEventListener('keydown', onKey)
  document.documentElement.style.overflow = ''
  if (relogio) clearInterval(relogio)
  if (atraso) clearTimeout(atraso)
  fechar()
})

// os desenhos das opções: traço simples, um por resposta
const ICONES: Record<string, string> = {
  arvore: 'M12 21v-7M12 14c-3.5 0-6-2.4-6-5.6C6 5.4 8.7 3 12 3s6 2.4 6 5.4c0 3.2-2.5 5.6-6 5.6ZM9 21h6',
  broto: 'M12 21v-8M12 13c0-3.3-2.7-6-6-6 0 3.3 2.7 6 6 6ZM12 11c0-3 2.4-5.5 5.5-5.5 0 3-2.4 5.5-5.5 5.5ZM8 21h8',
  semente: 'M12 20c-3.9 0-7-3.1-7-7 0-4.5 7-10 7-10s7 5.5 7 10c0 3.9-3.1 7-7 7ZM12 20v-6',
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
  nuvem: 'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z',
  lua: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z',
  queda: 'M3 6l6 6 4-4 8 8M21 10v6h-6',
  bussola: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM15.5 8.5l-2 5-5 2 2-5 5-2Z',
  moeda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.6 0-2.7.8-2.7 2s1.1 1.7 2.7 2c1.6.3 2.7.9 2.7 2.1s-1.2 1.9-2.7 1.9c-1.2 0-2.2-.5-2.7-1.3M12 6.5v1.5M12 16v1.5',
  pecas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  certo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.7 2.7L16 9.8',
  talvez: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12h8',
  pergunta: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
  sobe: 'M3 18l6-6 4 4 8-8M21 8v6M21 8h-6',
  escudo: 'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3Z',
}
</script>

<template>
  <Teleport to="body">
    <Transition name="aqz">
      <div v-if="aberto" class="aqz" @click="fechar">
        <div ref="cardRef" class="aqz__card" :class="{ 'aqz__card--escuro': passo.tipo === 'respiro' }" role="dialog" aria-modal="true" :aria-labelledby="tituloId" tabindex="-1" @click.stop>
          <!-- o topo: voltar, a barra e fechar -->
          <div class="aqz__topo">
            <button type="button" class="aqz__icone-btn" :class="{ 'aqz__icone-btn--fora': !podeVoltar }" aria-label="Voltar" :disabled="!podeVoltar" @click="voltar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <div class="aqz__barra" role="progressbar" aria-label="Andamento do quiz" :aria-valuenow="Math.round(progresso * 100)" aria-valuemin="0" aria-valuemax="100">
              <span class="aqz__barra-cheia" :style="{ transform: `scaleX(${progresso})` }" />
            </div>
            <button type="button" class="aqz__icone-btn" aria-label="Fechar" @click="fechar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div class="aqz__corpo">
            <Transition :name="indo === 'frente' ? 'aqz-frente' : 'aqz-tras'" mode="out-in">
              <!-- uma pergunta -->
              <section v-if="passo.tipo === 'pergunta'" :key="`p-${indice}`" class="aqz__passo">
                <NuEyebrow como="p" class="aqz__conta">Pergunta {{ feitas + 1 }} de {{ totalPerguntas }}</NuEyebrow>
                <h2 :id="tituloId" class="aqz__titulo">{{ passo.pergunta.titulo }}</h2>
                <p v-if="passo.pergunta.sub" class="aqz__sub">{{ passo.pergunta.sub }}</p>

                <!-- os bancos: os logos -->
                <div v-if="passo.pergunta.forma === 'bancos'" class="aqz__bancos">
                  <button
                    v-for="o in passo.pergunta.opcoes" :key="o.id" type="button" class="aqz__banco"
                    :class="{ 'aqz__banco--sim': marcados(passo.pergunta).includes(o.id), 'aqz__banco--texto': !instituicao(o.id) }"
                    :aria-pressed="marcados(passo.pergunta).includes(o.id)"
                    @click="escolher(passo.pergunta, o)"
                  >
                    <ClienteInstLogo v-if="instituicao(o.id)" :inst="instituicao(o.id)!" :size="34" />
                    <span class="aqz__banco-nome">{{ instituicao(o.id)?.name ?? o.t }}</span>
                    <span class="aqz__marca" aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                  </button>
                </div>

                <!-- a grade: três cartões altos com o desenho grande -->
                <div v-else-if="passo.pergunta.forma === 'grade'" class="aqz__grade">
                  <button
                    v-for="o in passo.pergunta.opcoes" :key="o.id" type="button" class="aqz__cartao"
                    :class="{ 'aqz__cartao--sim': marcados(passo.pergunta).includes(o.id) }"
                    :aria-pressed="marcados(passo.pergunta).includes(o.id)"
                    @click="escolher(passo.pergunta, o)"
                  >
                    <span class="aqz__desenho" :class="`aqz__desenho--${o.icone}`" aria-hidden="true">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="ICONES[o.icone ?? ''] ?? ''" /></svg>
                    </span>
                    <span class="aqz__cartao-t">{{ o.t }}</span>
                  </button>
                </div>

                <!-- a lista -->
                <div v-else class="aqz__lista">
                  <button
                    v-for="o in passo.pergunta.opcoes" :key="o.id" type="button" class="aqz__opcao"
                    :class="{ 'aqz__opcao--sim': marcados(passo.pergunta).includes(o.id) }"
                    :aria-pressed="marcados(passo.pergunta).includes(o.id)"
                    @click="escolher(passo.pergunta, o)"
                  >
                    <span class="aqz__opcao-icone" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="ICONES[o.icone ?? ''] ?? ''" /></svg>
                    </span>
                    <span class="aqz__opcao-t">{{ o.t }}</span>
                    <span v-if="passo.pergunta.multipla" class="aqz__marca" aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                  </button>
                </div>

                <NuBotaoSeta
                  v-if="passo.pergunta.multipla" largo class="aqz__seguir"
                  :disabled="!marcados(passo.pergunta).length" @click="avancar"
                >Continuar</NuBotaoSeta>
              </section>

              <!-- respiro 1: o aviso de exemplo -->
              <section v-else-if="passo.tipo === 'respiro' && passo.id === 'avisos'" :key="`r-${indice}`" class="aqz__passo aqz__passo--escuro">
                <h2 :id="tituloId" class="aqz__titulo aqz__titulo--claro">{{ avisos.titulo }}</h2>
                <p class="aqz__sub aqz__sub--claro">{{ avisos.texto }}</p>
                <div class="aqz__celular" aria-label="Exemplo de aviso da Aportou" role="img">
                  <span class="aqz__exemplo">Exemplo de aviso</span>
                  <div class="aqz__aviso">
                    <MarcaIcone class="aqz__aviso-logo" :tamanho="34" />
                    <span class="aqz__aviso-txt">
                      <span class="aqz__aviso-topo"><strong>Aportou</strong><span>agora</span></span>
                      <span class="aqz__aviso-msg">Sua carteira caiu 3,1% hoje, mais que a bolsa (−1,2%). Os bancos puxaram.</span>
                    </span>
                  </div>
                  <div class="aqz__aviso aqz__aviso--atras">
                    <MarcaIcone class="aqz__aviso-logo" :tamanho="34" />
                    <span class="aqz__aviso-txt">
                      <span class="aqz__aviso-topo"><strong>Aportou</strong><span>ontem</span></span>
                      <span class="aqz__aviso-msg">Tudo normal. Sua carteira subiu 0,4%; a bolsa, 0,3%.</span>
                    </span>
                  </div>
                </div>
                <NuBotaoSeta largo variante="creme" class="aqz__seguir aqz__seguir--claro" @click="avancar">Continuar</NuBotaoSeta>
              </section>

              <!-- respiro 2: os 2.000 cenários se desenhando -->
              <section v-else-if="passo.tipo === 'respiro'" :key="`r-${indice}`" class="aqz__passo aqz__passo--escuro">
                <h2 :id="tituloId" class="aqz__titulo aqz__titulo--claro">{{ cenarios.titulo }}</h2>
                <p class="aqz__sub aqz__sub--claro">{{ cenarios.texto }}</p>
                <div class="aqz__leque">
                  <AssinaturaExemploCaminhos :altura="230" />
                </div>
                <NuBotaoSeta largo variante="creme" class="aqz__seguir aqz__seguir--claro" @click="avancar">Continuar</NuBotaoSeta>
              </section>

              <!-- a conta: para onde mandamos o plano (só para quem chega sem conta) -->
              <section v-else-if="passo.tipo === 'conta'" :key="`c-${indice}`" class="aqz__passo">
                <template v-if="cad.etapa.value === 'contato'">
                  <NuEyebrow como="p">Sua conta</NuEyebrow>
                  <h2 :id="tituloId" class="aqz__titulo">Para onde mandamos o seu plano?</h2>
                  <p class="aqz__sub">{{ socialNoQuiz ? 'Com a sua conta Apple ou Google, num toque. Ou pelo e-mail, com um código de 6 números, sem senha.' : 'O seu e-mail. Mandamos um código de 6 números para confirmar, sem senha.' }}</p>
                  <LoginSocial
                    class="aqz__social" divisor="ou com o e-mail" :disabled="cad.enviando.value"
                    @google="entrarSocial('google', $event)" @apple="entrarSocial('apple', $event)" @error="erroDoSocial = true; cad.erro.value = $event"
                  />
                  <form class="aqz__form" @submit.prevent="pedirCodigo">
                    <label class="aqz__rotulo" for="aqz-email">E-mail</label>
                    <input id="aqz-email" v-model="email" class="aqz__campo" :class="{ 'aqz__campo--erro': campoComErro }" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com" required :aria-invalid="campoComErro">
                    <input v-model="isca" class="aqz__isca" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
                    <p v-if="cad.erro.value" class="aqz__erro-claro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ cad.erro.value }}</span></p>
                    <NuBotaoSeta type="submit" largo class="aqz__seguir" :loading="cad.enviando.value" :disabled="!email.trim()">{{ cad.enviando.value ? 'Enviando o código' : 'Ver o meu plano' }}</NuBotaoSeta>
                  </form>
                  <p class="aqz__miudo">Ao continuar, você cria a sua conta na Aportou e aceita os <NuxtLink to="/institucional/terms" target="_blank">Termos</NuxtLink> e a <NuxtLink to="/institucional/privacy" target="_blank">Privacidade</NuxtLink>.</p>
                </template>
                <template v-else>
                  <NuEyebrow como="p">Código</NuEyebrow>
                  <h2 :id="tituloId" class="aqz__titulo">Confira o seu e-mail.</h2>
                  <p class="aqz__sub">Mandamos um código de 6 números para <strong>{{ cad.contato.value }}</strong>.</p>
                  <form class="aqz__form" @submit.prevent="confirmarCodigo">
                    <label class="aqz__rotulo" for="aqz-codigo">Código</label>
                    <input id="aqz-codigo" v-model="codigo" class="aqz__campo aqz__campo--codigo" :class="{ 'aqz__campo--erro': !!cad.erro.value }" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" required :aria-invalid="!!cad.erro.value">
                    <p v-if="cad.erro.value" class="aqz__erro-claro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ cad.erro.value }}</span></p>
                    <NuBotaoSeta type="submit" largo class="aqz__seguir" :loading="cad.enviando.value" :disabled="codigo.replace(/\D/g, '').length !== 6">{{ cad.enviando.value ? 'Confirmando' : 'Confirmar' }}</NuBotaoSeta>
                  </form>
                  <div class="aqz__links">
                    <span v-if="cad.reenviarEm.value > 0" class="aqz__espera">Reenviar em {{ cad.reenviarEm.value }} s</span>
                    <NuLinkSeta v-else @click="cad.reenviar('/assinar')">Reenviar o código</NuLinkSeta>
                    <NuLinkSeta tom="tinta" @click="cad.trocarContato()">Trocar o e-mail</NuLinkSeta>
                  </div>
                </template>
              </section>

              <!-- a montagem -->
              <section v-else-if="passo.tipo === 'montando'" :key="`m-${indice}`" class="aqz__passo aqz__passo--centro">
                <h2 :id="tituloId" class="aqz__titulo">Anotando o seu plano.</h2>
                <ol class="aqz__montagem" aria-live="polite">
                  <li v-for="(l, i) in linhasDaMontagem" :key="i" class="aqz__linha" :class="{ 'aqz__linha--acesa': i < acesas, 'aqz__linha--agora': i === acesas }">
                    <span class="aqz__linha-marca" aria-hidden="true">
                      <svg v-if="i < acesas" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                    {{ l }}
                  </li>
                </ol>
              </section>

              <!-- o resultado e a oferta -->
              <!-- os dados do titular: CPF e WhatsApp, antes do pagamento -->
              <section v-else-if="pedirDados" key="dados" class="aqz__passo">
                <NuEyebrow como="p">Seus dados</NuEyebrow>
                <h2 :id="tituloId" class="aqz__titulo">Falta pouco.</h2>
                <p class="aqz__sub">{{ subDosDados }}</p>
                <form class="aqz__form" @submit.prevent="enviarDados">
                  <template v-if="falta.cpf">
                    <label class="aqz__rotulo" for="aqz-cpf">CPF</label>
                    <input id="aqz-cpf" :value="cpf" class="aqz__campo" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" required @input="cpf = formatarCpf(($event.target as HTMLInputElement).value)">
                  </template>
                  <template v-if="falta.email">
                    <label class="aqz__rotulo" :class="{ 'aqz__rotulo--depois': falta.cpf }" for="aqz-email-real">{{ falta.relay ? 'O seu e-mail de verdade' : 'E-mail' }}</label>
                    <input id="aqz-email-real" v-model="emailReal" class="aqz__campo" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com" required>
                  </template>
                  <template v-if="falta.celular">
                    <label class="aqz__rotulo" :class="{ 'aqz__rotulo--depois': falta.cpf || falta.email }" for="aqz-cel">Celular (WhatsApp)</label>
                    <input id="aqz-cel" :value="celular" class="aqz__campo" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(11) 98765-4321" required @input="celular = formatarCelular(($event.target as HTMLInputElement).value)">
                  </template>
                  <!-- o aceite fica colado ao celular e é obrigatório (15/11/2026) -->
                  <label v-if="!semAceiteWhatsapp" class="aqz__aceite">
                    <input ref="caixaAceite" v-model="aceiteWhatsapp" type="checkbox" class="aqz__aceite-caixa" :class="{ 'aqz__aceite-caixa--erro': !!erroAceite }" aria-required="true" :aria-invalid="!!erroAceite" :aria-describedby="erroAceite ? 'aqz-aceite-erro' : undefined">
                    <span>{{ TEXTO_ACEITE_WHATSAPP }}</span>
                  </label>
                  <p v-if="erroAceite" id="aqz-aceite-erro" class="aqz__erro-claro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ erroAceite }}</span></p>
                  <p v-if="erroDados || erro" class="aqz__erro-claro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ erroDados || erro }}</span></p>
                  <NuBotaoSeta type="submit" largo class="aqz__seguir" :loading="abrindo" :disabled="!dadosProntos">{{ abrindo ? 'Abrindo o pagamento' : primeiraAssinatura ? 'Começar 3 dias grátis' : 'Ir para o pagamento' }}</NuBotaoSeta>
                </form>
                <p class="aqz__miudo">O pagamento é na Stripe, com o cartão. {{ falta.cpf ? 'O CPF fica guardado com segurança e não aparece para ninguém.' : 'Os seus dados ficam guardados com segurança.' }}</p>
              </section>

              <section v-else :key="`f-${indice}`" class="aqz__passo">
                <NuEyebrow como="p">Seu plano</NuEyebrow>
                <h2 :id="tituloId" class="aqz__titulo">{{ titulo }}</h2>
                <p class="aqz__sub">O que a Aportou vai fazer pela sua carteira:</p>
                <ul class="aqz__itens">
                  <li v-for="it in itens" :key="it.id" class="aqz__item">
                    <span class="aqz__item-marca" aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                    <span>
                      <strong class="aqz__item-t">{{ it.titulo }}</strong>
                      <span class="aqz__item-d">{{ it.texto }}</span>
                    </span>
                  </li>
                </ul>

                <div class="aqz__oferta">
                  <NuSelo class="aqz__oferta-selo" tom="azul" sobre="escuro">Preço de lançamento</NuSelo>
                  <div class="aqz__oferta-preco">
                    <strong>{{ PRECO_MENSAL }}</strong><span>por mês</span>
                  </div>
                  <p class="aqz__oferta-letra">
                    <template v-if="primeiraAssinatura">
                      {{ DIAS_GRATIS }} dias grátis para testar. A primeira cobrança é no dia {{ primeira }},
                      e a gente avisa por e-mail um dia antes.
                      Cancele quando quiser, em Configurações: cancelou antes, não paga nada.
                    </template>
                    <template v-else>Cobrança hoje, no cartão, e depois uma vez por mês. Cancele quando quiser.</template>
                  </p>
                  <NuBotaoSeta largo class="aqz__pagar" :loading="abrindo" @click="irParaPagamento">{{ abrindo ? 'Abrindo o pagamento' : primeiraAssinatura ? 'Começar 3 dias grátis' : `Assinar por ${PRECO_MENSAL}/mês` }}</NuBotaoSeta>
                  <p v-if="erro" class="aqz__erro" role="alert">{{ erro }}</p>
                </div>
              </section>
            </Transition>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.aqz {
  position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 24px;
  background: var(--nu-veu); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) backwards;
}
.aqz__card {
  position: relative; display: flex; flex-direction: column; width: min(640px, 100%); height: min(760px, calc(100dvh - 48px));
  background: var(--nu-page); border-radius: var(--nu-r-card-lg); box-shadow: var(--nu-shadow-float); overflow: hidden; outline: none;
  animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) backwards;
}
/* nos respiros o cartão inteiro vira azul-marinho */
.aqz__card { transition: background-color var(--nu-dur-lenta) var(--nu-ease-cor); }
.aqz__card--escuro { background: var(--nu-navy); }
.aqz__card--escuro .aqz__icone-btn { background: var(--nu-dark-chip); color: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-dark-chip-line); }
.aqz__card--escuro .aqz__barra { background: var(--nu-dark-chip-line); }
.aqz__card--escuro .aqz__barra-cheia { background: var(--nu-blue-on-dark); }
.aqz__topo { display: flex; align-items: center; gap: 16px; padding: 16px 20px 8px; }
.aqz__icone-btn {
  display: grid; place-items: center; width: 44px; height: 44px; flex-shrink: 0; border: 0; border-radius: 50%;
  background: var(--nu-white); color: var(--nu-ink); cursor: pointer; box-shadow: var(--nu-shadow-quente);
  transition: opacity var(--nu-dur-media) var(--nu-ease-cor), background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.aqz__icone-btn:hover { background: var(--nu-row-hover); }
.aqz__icone-btn:active { transform: scale(.94); }
.aqz__card--escuro .aqz__icone-btn:hover { background: var(--nu-navy-3); }
.aqz__icone-btn--fora { opacity: 0; pointer-events: none; }
.aqz__icone-btn:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
/* o progresso: um fio de 4px; o cheio anda na curva do que muda de lugar */
.aqz__barra { flex: 1; height: 4px; border-radius: var(--nu-r-pill); background: var(--nu-line-2); overflow: hidden; }
.aqz__barra-cheia { display: block; height: 100%; background: var(--nu-blue); border-radius: inherit; transform-origin: left; transition: transform var(--nu-dur-lenta) var(--nu-ease-troca); }

.aqz__corpo { flex: 1; overflow-y: auto; overflow-x: hidden; }
.aqz__passo { display: flex; flex-direction: column; min-height: 100%; padding: 24px clamp(24px, 5vw, 48px) 32px; }
.aqz__passo--centro { justify-content: center; }
.aqz__passo--escuro { background: var(--nu-navy); }
.aqz__conta { font-variant-numeric: tabular-nums; }
.aqz__titulo { margin: 16px 0 0; color: var(--nu-ink); font-size: clamp(28px, 4.4vw, 38px); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.05; text-wrap: balance; }
.aqz__titulo:focus { outline: none; }
.aqz__titulo--claro { color: var(--nu-white); margin-top: 16px; }
.aqz__sub { margin: 12px 0 0; color: var(--nu-gray-3); font-size: 17px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.5; }
.aqz__sub--claro { color: var(--nu-on-dark); }

/* a lista */
/* as opções são cartões clicáveis: no hover sobem 2px e ganham a sombra de cartão;
   apertadas afundam; a escolhida ganha o anel cobalto de 2px */
.aqz__lista { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; }
.aqz__opcao, .aqz__cartao, .aqz__banco {
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-media) var(--nu-ease-saida);
}
.aqz__opcao {
  display: flex; align-items: center; gap: 16px; width: 100%; padding: 12px 16px; text-align: left;
  border: 0; border-radius: var(--nu-r-tile); background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2), var(--nu-shadow-quente);
  color: var(--nu-ink); font-family: inherit; cursor: pointer;
}
@media (hover: hover) {
  .aqz__opcao:hover, .aqz__cartao:hover, .aqz__banco:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1px var(--nu-borda-campo), var(--nu-shadow-card); }
}
.aqz__opcao:active, .aqz__cartao:active, .aqz__banco:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.aqz__opcao:focus-visible, .aqz__cartao:focus-visible, .aqz__banco:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.aqz__opcao--sim, .aqz__opcao--sim:hover { box-shadow: inset 0 0 0 2px var(--nu-blue), var(--nu-shadow-quente); }
.aqz__opcao-icone {
  display: grid; place-items: center; width: 44px; height: 44px; flex-shrink: 0; border-radius: var(--nu-r-chip); background: var(--nu-blue-bg); color: var(--nu-blue-text);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.aqz__opcao--sim .aqz__opcao-icone { background: var(--nu-blue); color: var(--nu-white); }
.aqz__opcao-t { flex: 1; font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); }

/* o visto da escolha múltipla */
.aqz__marca {
  display: grid; place-items: center; width: 22px; height: 22px; flex-shrink: 0; border-radius: 50%;
  box-shadow: inset 0 0 0 1.5px var(--nu-borda-campo); color: transparent;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), color var(--nu-dur-rapida) var(--nu-ease-cor), box-shadow var(--nu-dur-rapida) var(--nu-ease-cor);
}
.aqz__marca svg { transform: scale(.6); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.aqz__opcao--sim .aqz__marca, .aqz__banco--sim .aqz__marca { background: var(--nu-blue); color: var(--nu-white); box-shadow: none; }
.aqz__opcao--sim .aqz__marca svg, .aqz__banco--sim .aqz__marca svg { transform: none; }

/* a grade da primeira pergunta */
.aqz__grade { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 24px; }
.aqz__cartao {
  display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px 12px; text-align: center;
  border: 0; border-radius: var(--nu-r-panel); background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2), var(--nu-shadow-quente);
  font-family: inherit; cursor: pointer;
}
.aqz__cartao--sim, .aqz__cartao--sim:hover { box-shadow: inset 0 0 0 2px var(--nu-blue), var(--nu-shadow-quente); }
.aqz__desenho { display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; }
.aqz__desenho--arvore { background: var(--nu-green-bg); color: var(--nu-green-text); }
.aqz__desenho--broto { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.aqz__desenho--semente { background: var(--nu-amber-bg); color: var(--nu-amber-text); }
.aqz__cartao-t { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); line-height: 1.25; }

/* os bancos */
.aqz__bancos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 24px; }
.aqz__banco {
  display: flex; align-items: center; gap: 12px; padding: 8px 12px 8px 8px; text-align: left;
  border: 0; border-radius: var(--nu-r-tile); background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2), var(--nu-shadow-quente);
  font-family: inherit; cursor: pointer;
}
.aqz__banco--texto { padding-left: 16px; min-height: 50px; }
.aqz__banco--sim, .aqz__banco--sim:hover { box-shadow: inset 0 0 0 2px var(--nu-blue), var(--nu-shadow-quente); }
.aqz__banco :deep(.cil) { border-radius: 10px; }
.aqz__banco-nome { flex: 1; min-width: 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* continuar: a pílula com a seta (NuBotaoSeta); aqui fica só o lugar dela */
.aqz__seguir { margin-top: auto; flex: none; }
.aqz__lista + .aqz__seguir, .aqz__bancos + .aqz__seguir { margin-top: 24px; }
.aqz__seguir--claro { margin-top: 32px; }

/* a conta */
.aqz__social { margin-top: 24px; }
.aqz__social + .aqz__form { margin-top: 16px; }
.aqz__form { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; }
.aqz__rotulo { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); }
/* o campo da Aportou: hover escurece a borda; o foco acende o anel de 3px, que aperta de 4 para 1px */
.aqz__campo {
  height: 56px; box-sizing: border-box; padding: 0 18px; border: 1.5px solid var(--nu-borda-campo); border-radius: var(--nu-r-input); background: var(--nu-white);
  color: var(--nu-ink); font-family: inherit; font-size: 17px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto);
  outline: 3px solid transparent; outline-offset: 4px;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), outline-color var(--nu-dur-rapida) var(--nu-ease-cor), outline-offset var(--nu-dur-media) var(--nu-ease-saida);
}
.aqz__campo::placeholder { color: var(--nu-placeholder); }
.aqz__campo:hover { border-color: var(--nu-borda-campo-hover); }
.aqz__campo:focus { outline-color: var(--nu-blue); outline-offset: 1px; border-color: var(--nu-blue); }
.aqz__campo--erro, .aqz__campo--erro:hover { border-color: var(--nu-red); }
.aqz__campo--erro:focus { border-color: var(--nu-red); outline-color: var(--nu-red); }
.aqz__campo--codigo { letter-spacing: .4em; font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.aqz__rotulo--depois { margin-top: 12px; }
.aqz__rotulo span { color: var(--nu-gray); font-weight: var(--nu-w-texto); }
.aqz__miudo--junto { margin-top: 0; }
.aqz__aceite { display: flex; align-items: flex-start; gap: 12px; margin-top: 8px; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; cursor: pointer; }
.aqz__aceite-caixa { flex: none; width: 22px; height: 22px; margin: 0; accent-color: var(--nu-blue); cursor: pointer; }
.aqz__aceite-caixa--erro { outline: 2px solid var(--nu-red); outline-offset: 2px; }
.aqz__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
.aqz__form .aqz__seguir { margin-top: 16px; }
/* o erro: a frase com o ícone, no vermelho, entrando com fade */
.aqz__erro-claro {
  display: flex; align-items: flex-start; gap: 6px; margin: 4px 0 0; color: var(--nu-red-text); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.45;
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) both;
}
.aqz__erro-icone { flex: none; margin-top: 1px; }
.aqz__miudo { margin: 16px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.aqz__miudo a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.aqz__links { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 24px; min-height: 44px; margin-top: 16px; font-size: 15px; }
.aqz__espera { color: var(--nu-gray); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

/* o aviso de exemplo */
.aqz__celular { position: relative; display: flex; flex-direction: column; gap: 12px; margin-top: 32px; padding: 24px 16px; border-radius: var(--nu-r-card); background: var(--nu-dark-chip); box-shadow: inset 0 0 0 1px var(--nu-dark-chip-line); }
.aqz__exemplo { color: var(--nu-on-dark-2); font-size: 12px; font-weight: var(--nu-w-medio); text-transform: uppercase; letter-spacing: var(--nu-ls-caixa); }
/* raio concêntrico: o do celular (28) menos o respiro (16) */
.aqz__aviso {
  display: flex; gap: 12px; padding: 12px; border-radius: calc(var(--nu-r-card) - 12px); background: color-mix(in srgb, var(--nu-creme) 96%, transparent); color: var(--nu-ink);
  animation: aqz-aviso var(--nu-dur-entrada) var(--nu-ease-saida) 240ms backwards;
}
.aqz__aviso--atras { opacity: .55; transform: scale(.97); animation-delay: 120ms; }
.aqz__aviso-txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.aqz__aviso-topo { display: flex; justify-content: space-between; gap: 8px; font-size: var(--nu-fs-sm); }
.aqz__aviso-topo strong { font-weight: var(--nu-w-forte); }
.aqz__aviso-topo span { color: var(--nu-gray); font-weight: var(--nu-w-texto); }
.aqz__aviso-msg { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.4; }
@keyframes aqz-aviso { from { opacity: 0; transform: translateY(-14px) scale(.98); } }

.aqz__leque { margin-top: 24px; }

/* a montagem */
/* a montagem: cada linha acende quando chega a vez; a da vez respira devagar */
.aqz__montagem { list-style: none; margin: 32px 0 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.aqz__linha { display: flex; align-items: center; gap: 12px; color: var(--nu-gray); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.aqz__linha--acesa, .aqz__linha--agora { color: var(--nu-ink); }
.aqz__linha-marca {
  display: grid; place-items: center; width: 24px; height: 24px; flex-shrink: 0; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--nu-line); color: var(--nu-white);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.aqz__linha-marca svg { animation: lco-check var(--nu-dur-media) var(--nu-ease-saida) both; }
.aqz__linha--acesa .aqz__linha-marca { background: var(--nu-green); box-shadow: none; }
.aqz__linha--agora .aqz__linha-marca { box-shadow: inset 0 0 0 1.5px var(--nu-blue); animation: aqz-pulso var(--nu-dur-respiro) var(--nu-ease-cor) infinite; }
@keyframes aqz-pulso { 50% { box-shadow: inset 0 0 0 1.5px var(--nu-blue), 0 0 0 4px var(--nu-blue-tint); } }
@keyframes lco-check { from { opacity: 0; transform: scale(.6); } }

/* o resultado */
.aqz__itens { list-style: none; margin: 24px 0 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.aqz__item { display: flex; gap: 12px; animation: aqz-entra var(--nu-dur-lenta) var(--nu-ease-saida) backwards; }
.aqz__item:nth-child(2) { animation-delay: 60ms; }
.aqz__item:nth-child(3) { animation-delay: 120ms; }
.aqz__item:nth-child(4) { animation-delay: 180ms; }
.aqz__item:nth-child(n + 5) { animation-delay: 240ms; }
.aqz__item-marca { display: grid; place-items: center; width: 24px; height: 24px; flex-shrink: 0; margin-top: 1px; border-radius: 50%; background: var(--nu-green); color: var(--nu-white); }
.aqz__item-t { display: block; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); }
.aqz__item-d { display: block; margin-top: 2px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.aqz__oferta { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; padding: 24px; border-radius: var(--nu-r-card); background: var(--nu-ink); box-shadow: var(--nu-shadow-escuro); animation: aqz-entra var(--nu-dur-lenta) var(--nu-ease-saida) 300ms backwards; }
/* o selo é o NuSelo azul sobre o carvão; aqui só o lugar e a caixa alta do eyebrow */
.aqz__oferta-selo { align-self: flex-start; text-transform: uppercase; letter-spacing: var(--nu-ls-caixa); font-size: 12px; }
.aqz__oferta-preco { display: flex; align-items: baseline; gap: 8px; }
.aqz__oferta-preco strong { color: var(--nu-white); font-size: clamp(36px, 5vw, 46px); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); font-variant-numeric: tabular-nums; line-height: 1; }
.aqz__oferta-preco span { color: var(--nu-on-dark); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.aqz__oferta-letra { margin: 0; color: var(--nu-on-dark); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.5; }
.aqz__erro { margin: 0; color: var(--nu-red-soft); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.5; }
@keyframes aqz-entra { from { opacity: 0; transform: translateY(12px); } }

/* as trocas de passo: o que sai some rápido (160ms, 8px); o que entra desliza 16px e assenta */
.aqz-frente-leave-active, .aqz-tras-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-cor); }
.aqz-frente-enter-active, .aqz-tras-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.aqz-frente-enter-from { opacity: 0; transform: translateX(16px); }
.aqz-frente-leave-to { opacity: 0; transform: translateX(-8px); }
.aqz-tras-enter-from { opacity: 0; transform: translateX(-16px); }
.aqz-tras-leave-to { opacity: 0; transform: translateX(8px); }
/* abrir é a animação do próprio cartão (nu-subir) e do véu (nu-surgir); fechar é o inverso, mais rápido */
.aqz-leave-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }
.aqz-leave-active .aqz__card { transition: transform var(--nu-dur-media) var(--nu-ease-cor), opacity var(--nu-dur-media) var(--nu-ease-cor); }
.aqz-leave-to { opacity: 0; }
.aqz-leave-to .aqz__card { transform: translateY(8px) scale(.99); opacity: 0; }

/* no celular, a tela inteira */
@media (max-width: 640px) {
  .aqz { padding: 0; }
  .aqz__card { width: 100%; height: 100dvh; border-radius: 0; animation-name: nu-surgir; }
  .aqz__grade { grid-template-columns: minmax(0, 1fr); }
  /* os bancos em duas colunas: o nome inteiro vale mais que o visto (a borda azul já marca) */
  .aqz__banco .aqz__marca { display: none; }
  .aqz__banco { gap: 8px; padding-right: 8px; }
  .aqz__banco-nome { font-size: var(--nu-fs-xs); }
  .aqz__cartao { flex-direction: row; padding: 14px 16px; gap: 14px; text-align: left; }
  .aqz__desenho { width: 56px; height: 56px; }
  .aqz__desenho svg { width: 28px; height: 28px; }
}
@media (prefers-reduced-motion: reduce) {
  .aqz-frente-enter-active, .aqz-frente-leave-active, .aqz-tras-enter-active, .aqz-tras-leave-active,
  .aqz-leave-active, .aqz-leave-active .aqz__card, .aqz__barra-cheia { transition: none; }
  .aqz, .aqz__card, .aqz__aviso, .aqz__item, .aqz__oferta, .aqz__linha--agora .aqz__linha-marca, .aqz__linha-marca svg, .aqz__erro-claro { animation: none; }
  .aqz__opcao:hover, .aqz__cartao:hover, .aqz__banco:hover, .aqz__opcao:active, .aqz__cartao:active, .aqz__banco:active { transform: none; }
}
</style>
