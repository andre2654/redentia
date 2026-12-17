<script setup lang="ts">
// O quiz da assinatura (Q1Quiz, 07/12/2026): tela cheia, três perguntas, um
// retrato parado e o cartão. Substitui o quiz de 31/10/2026 (seis perguntas,
// dois respiros, a montagem animada). A conta voltou para antes do resultado
// em 10/12/2026 (ver passosDoQuiz).
//
//  1. Onde estão os seus investimentos? (vários; "Continuar com N bancos")
//  2. O que você quer ver primeiro?     (um só, avança sozinha)
//  3. Como você prefere acompanhar?  (um só, avança sozinha)
//  4. A conta, só para quem chega sem ela: Apple, Google ou e-mail com o
//     código de 6 números (useCadastroInline, o mesmo cadastro do /login).
//     Distingue a conta do plano de carteira conectada.
//  5. O resultado: o retrato do assunto escolhido (selo "Ilustração"), os
//     bancos marcados, o aviso escolhido e as condições da assinatura.
//  6. Os dados do titular (CPF, e-mail, celular).
//
// Gestos: escolha única avança sozinha (0,22 s para o toque aparecer); Enter
// continua; Esc sai; "Sair" fica no topo em todo passo. Acessibilidade do
// NuDayModal: useModalA11y (Tab preso + foco devolvido); a cada passo o foco
// vai para o título (o leitor de tela anuncia a pergunta nova).
// As regras e as frases estão em utils/quizAssinatura.
import type { AppleCredencial } from '~/composables/useAppleAuth'
import { DIAS_GRATIS, TEXTO_ACEITE_WHATSAPP, VERSAO_ACEITE_WHATSAPP, emailValido, oQueFaltaNoTitular, PRECO_MENSAL, cpfValido, formatarCelular, formatarCpf, normalizarCelular } from '~/utils/assinatura'
import { INSTITUICOES } from '~/content/instituicoes'
import {
  passosDoQuiz,
  alternarBanco,
  avisoDoResultado,
  escolhasNoNome,
  guardarBancosDoQuiz,
  guardarChamarDoQuiz,
  linhaDosBancos,
  nomeDoPasso,
  opcoesNaOrdem,
  retratoDoResultado,
  rotuloDosBancos,
  tituloDaConta,
  tituloDoRetrato,
  veioPelosCenarios,
  BANCOS_DO_QUIZ,
  type Opcao,
  type Pergunta,
  type Respostas,
} from '~/utils/quizAssinatura'

import { assuntoDaVisita, lembrarAssunto, perguntasSalvas, salvarPerguntas, limparPerguntas } from '~/utils/jornadaAportou'

const teste = useTesteAportou('conta')
const interesse = ref<ReturnType<typeof assuntoDaVisita>>()
const { aberto, direto, montado, fechar, evento, origem } = useQuizAssinatura()
// quem veio pelo convite dos cenários acha os cenários no topo da pergunta 2 (11/12/2026)
const pelosCenarios = computed(() => veioPelosCenarios(origem.value))
const assinatura = useAssinatura()
const checkoutWhatsapp = useRoute().path === '/checkout-whatsapp'
const { erro, primeiraAssinatura, abrindo } = assinatura

// os dados do titular (01/11/2026; e-mail e celular obrigatórios em 02/11/2026):
// toda assinatura termina com e-mail real, celular e CPF. O passo pede só o que
// falta: quem entrou pelo celular dá o e-mail; quem entrou pelo e-mail dá o
// celular; o "Ocultar meu e-mail" da Apple dá um e-mail de verdade.
const cpf = ref('')
const celular = ref('')
const emailReal = ref('')
const erroDados = ref<string | null>(null)
const { user: usuario } = useAuthState()
// Um 422 é mais recente que o retrato inicial da conta. Manter os campos
// pedidos pelo servidor até a pessoa sair, inclusive durante uma nova tentativa.
const pendencias = reactive({ cpf: false, email: false, celular: false })
watch(assinatura.codigoErro, (codigo) => {
  if (!checkoutWhatsapp || !codigo) return
  if (codigo === 'cpf_necessario' || codigo === 'cpf_invalido') pendencias.cpf = true
  if (codigo.startsWith('email_')) pendencias.email = true
  if (codigo.startsWith('celular_')) pendencias.celular = true
}, { flush: 'sync' })
const falta = computed(() => {
  const campos = oQueFaltaNoTitular(assinatura.ent.value, usuario.value?.email)
  for (const campo of ['cpf', 'email', 'celular'] as const) campos[campo] ||= pendencias[campo]
  return campos
})
const precisaDosDados = computed(() => falta.value.cpf || falta.value.email || falta.value.celular)
const dadosProntos = computed(() =>
  (!falta.value.cpf || cpf.value.replace(/\D/g, '').length === 11)
  && (!falta.value.email || emailReal.value.trim().length > 3)
  && (!falta.value.celular || celular.value.replace(/\D/g, '').length >= 10))
/**
 * O checkout recusou (03/12/2026): o código curto vai para o funil do quiz
 * (quiz_checkout_recusado, `nome` = cpf_invalido, celular_em_uso, http_500…),
 * para a leitura do funil separar quem desistiu de quem bateu num erro.
 */
function registrarRecusa() {
  const codigo = assinatura.codigoErro.value
  if (codigo) evento('quiz_checkout_recusado', { nome: codigo })
}
/** "Começar os 3 dias grátis" no resultado: a conta (se falta), os dados (se faltam) ou o cartão. */
async function irParaPagamento() {
  evento('quiz_oferta', { nome: escolhasNoNome(respostas.value) }, respostas.value)
  erroDados.value = null
  // sem conta no resultado (a sessão caiu): volta ao passo da conta; quem abriu logado segue pelo /login do comecar
  if (!isAuthenticated.value) {
    if (PASSOS_.value.some((p) => p.tipo === 'conta')) irPara('conta')
    else await abrirPagamento()
    return
  }
  if (precisaDosDados.value) {
    irPara('dados')
    evento('quiz_dados_aberto')
    return
  }
  await abrirPagamento()
}
/** O Checkout da Stripe; o 422 de dados (cpf_necessario, email_necessario, celular_necessario…) volta ao passo dos dados. */
async function abrirPagamento() {
  const r = await assinatura.comecar()
  registrarRecusa()
  if (r === 'dados') irPara('dados')
}
watch([cpf, celular, emailReal], () => {
  if (!checkoutWhatsapp || !aberto.value || abrindo.value) return
  erroDados.value = erro.value = null
})
async function enviarDados() {
  if (abrindo.value) return
  erroDados.value = null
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
  evento('quiz_dados_enviados', { whatsapp: !!cel && falta.value.celular, email: falta.value.email, celular: falta.value.celular })
  await assinatura.comecar({
    ...(falta.value.cpf ? { cpf: cpf.value.replace(/\D/g, '') } : {}),
    ...(falta.value.email ? { email: emailReal.value.trim().toLowerCase() } : {}),
    ...(cel && falta.value.celular ? { celular: cel, whatsapp_consent_version: VERSAO_ACEITE_WHATSAPP } : {}),
  })
  registrarRecusa()
}
onMounted(() => { montado.value = true })
onBeforeUnmount(() => { montado.value = false })
const { isAuthenticated } = useAuthState()
// sem conta, a conta vem ANTES do resultado (passosDoQuiz): a pessoa cria a
// conta grátis aqui mesmo e só então vê o retrato e o preço
const semConta = ref(false)
const PASSOS_ = computed(() => passosDoQuiz(semConta.value))
const cad = useCadastroInline()
const email = ref('')
const contatoRef = ref<{ focar: () => void }>()
const isca = ref('')
// de onde veio o erro da conta: só o do e-mail pinta o campo de vermelho
const erroDoSocial = ref(false)
const campoComErro = computed(() => !!cad.erro.value && !erroDoSocial.value)

const indice = ref(0)
const respostas = ref<Respostas>({})
const indo = ref<'frente' | 'tras'>('frente')
const passo = computed(() => PASSOS_.value[indice.value]!)
/** as perguntas vêm primeiro: o índice do passo é o número da pergunta menos um */
const totalDePerguntas = computed(() => PASSOS_.value.filter((p) => p.tipo === 'pergunta').length)
const noResultado = computed(() => passo.value.tipo === 'resultado')

const instituicao = (slug: string) => INSTITUICOES.find((i) => i.slug === slug)

const cardRef = ref<HTMLElement | null>(null)
useModalA11y(cardRef, aberto)
const tituloId = useId()
const tituloRef = ref<HTMLElement | null>(null)
/** o passo novo entrou: o foco vai para o título (o leitor anuncia a pergunta) e a tela volta ao topo */
function entrou() {
  cardRef.value?.scrollTo({ top: 0 })
  tituloRef.value?.focus({ preventScroll: true })
}

function marcados(p: Pergunta): string[] {
  return respostas.value[p.id] ?? []
}
let atraso: ReturnType<typeof setTimeout> | null = null
function escolher(p: Pergunta, o: Opcao) {
  if (p.id === 'ver') lembrarAssunto(o.id)
  if (p.multipla) {
    respostas.value = { ...respostas.value, [p.id]: alternarBanco(marcados(p), o.id) }
    return
  }
  respostas.value = { ...respostas.value, [p.id]: [o.id] }
  if (atraso) clearTimeout(atraso)
  atraso = setTimeout(avancar, 220)
}

/** Vai a um passo (pelo índice) e registra a chegada no funil. */
function irParaIndice(i: number) {
  if (atraso) clearTimeout(atraso)
  if (i < 0 || i >= PASSOS_.value.length || i === indice.value) return
  indo.value = i > indice.value ? 'frente' : 'tras'
  indice.value = i
  const p = passo.value
  if (p.tipo === 'pergunta' || p.tipo === 'conta') salvarPerguntas(respostas.value)
  evento('quiz_passo', { passo: indice.value, nome: nomeDoPasso(p) }, respostas.value)
  if (p.tipo === 'resultado') {
    evento('quiz_resultado', { nome: escolhasNoNome(respostas.value) }, respostas.value)
    // a carteira vazia começa pelo primeiro banco marcado aqui; o "quando chamar" fica guardado
    teste.registrar()
    limparPerguntas()
    lembrarAssunto(respostas.value.ver?.[0])
    guardarBancosDoQuiz(respostas.value.bancos)
    guardarChamarDoQuiz(respostas.value.chamar)
  }
}
function irPara(tipo: 'resultado' | 'conta' | 'dados') {
  irParaIndice(PASSOS_.value.findIndex((p) => p.tipo === tipo))
}
function avancar() {
  let i = indice.value + 1
  // a conta já feita não se pede de novo (quem voltou às perguntas e respondeu outra vez)
  while (i < PASSOS_.value.length - 1 && PASSOS_.value[i]!.tipo === 'conta' && isAuthenticated.value) i++
  irParaIndice(i)
}
function voltar() {
  if (cad.enviando.value) return
  if (atraso) clearTimeout(atraso)
  // quem abriu direto nos dados fecha
  if (passo.value.tipo === 'dados' && direto.value === 'dados') return fechar()
  if (indice.value === 0) return
  let i = indice.value - 1
  // a conta já feita não tem volta: pula para a última pergunta
  while (i > 0 && PASSOS_.value[i]!.tipo === 'conta' && isAuthenticated.value) i--
  indo.value = 'tras'
  indice.value = i
}
/** "Mudar as respostas: voltar à pergunta 3" */
function mudarRespostas() {
  indo.value = 'tras'
  indice.value = passoDaUltimaPergunta.value - 1
}

// o passo da conta: o e-mail, o código e, confirmado, os dados
async function pedirCodigo() {
  erroDoSocial.value = false
  if (await cad.pedirCodigo(email.value, '/assinar', isca.value)) {
    evento('quiz_conta_codigo')
  }
}
/**
 * A conta acabou de abrir no quiz (03/12/2026): o snapshot da assinatura foi
 * lido deslogado (ent null), então o passo dos dados pediria o CPF a quem já
 * tem e prometeria 3 dias grátis a quem já usou. Relê agora; enquanto não
 * volta, o passo dos dados espera ("Conferindo os seus dados").
 */
const relendo = ref(false)
function releAssinatura() {
  relendo.value = true
  void assinatura.carregar(true).finally(() => { relendo.value = false })
}
function trocarEmail() {
  cad.trocarContato()
  nextTick(() => contatoRef.value?.focar())
}
async function confirmarCodigo(codigo: string) {
  const feito = await cad.confirmar(codigo)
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

// o resultado
const retrato = computed(() => retratoDoResultado(respostas.value))
const aviso = computed(() => avisoDoResultado(respostas.value))
const bancosMarcados = computed(() => (respostas.value.bancos ?? []).filter((b) => (BANCOS_DO_QUIZ as readonly string[]).includes(b)))
const logosDoTopo = computed(() => bancosMarcados.value.slice(0, 3).map(instituicao).filter((i): i is (typeof INSTITUICOES)[number] => !!i))
/** o número da última pergunta, para o "voltar à pergunta 3" */
const passoDaUltimaPergunta = totalDePerguntas

// a barra presa no pé do resultado (10/12/2026): no celular o botão da oferta
// fica a mais de uma tela do topo; enquanto ele não está à vista, a barra traz
// a mesma frase e o mesmo botão. Some quando o botão de verdade aparece.
const botaoDaOfertaAVista = ref(true)
let vigia: IntersectionObserver | null = null
function vigiarBotaoDaOferta(el: unknown) {
  vigia?.disconnect()
  vigia = null
  botaoDaOfertaAVista.value = true
  if (!(el instanceof HTMLElement) || typeof IntersectionObserver === 'undefined') return
  vigia = new IntersectionObserver(([e]) => { botaoDaOfertaAVista.value = !!e?.isIntersecting }, { root: cardRef.value })
  vigia.observe(el)
}
const barraDaOferta = computed(() => noResultado.value && !botaoDaOfertaAVista.value)

// o topo ganha fundo quando a tela rola (o "Sair" fica sempre à vista)
const rolou = ref(false)
function aoRolar(e: Event) {
  rolou.value = (e.target as HTMLElement).scrollTop > 8
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') return fechar()
  if (e.key !== 'Enter' || e.isComposing) return
  // Enter num botão, link ou campo faz o que ele já faz (enviar, escolher);
  // num banco, Enter continua (quem clicou e apertou Enter não quer desmarcar
  // o último banco: marcar pelo teclado é o Espaço)
  const alvo = e.target as HTMLElement | null
  if (!alvo?.closest('.aqz__banco') && alvo?.closest('button, a, input, textarea, select, label')) return
  const p = passo.value
  if (p.tipo !== 'pergunta' || !marcados(p.pergunta).length) return
  e.preventDefault()
  avancar()
}
watch(aberto, (open) => {
  if (import.meta.server) return
  if (atraso) clearTimeout(atraso)
  document.documentElement.style.overflow = open ? 'hidden' : ''
  if (open) {
    semConta.value = !isAuthenticated.value
    cad.trocarContato()
    erroDados.value = null
    interesse.value = ['home', 'whatsapp', 'retomar', 'topo', 'topo-mobile'].includes(origem.value) ? assuntoDaVisita() : undefined
    const salvo = origem.value === 'retomar' ? perguntasSalvas() : null
    respostas.value = salvo ?? {}
    if (!checkoutWhatsapp) email.value = cpf.value = celular.value = emailReal.value = ''
    indo.value = 'frente'
    rolou.value = false
    indice.value = direto.value === 'dados' ? PASSOS_.value.findIndex((p) => p.tipo === 'dados') : 0
    if (salvo && !direto.value) {
      const proximo = PASSOS_.value.findIndex(p => p.tipo !== 'pergunta' || !salvo[p.pergunta.id]?.length)
      if (proximo > 0) irParaIndice(proximo)
    }
    document.addEventListener('keydown', onKey)
  }
  else {
    document.removeEventListener('keydown', onKey)
  }
})
onBeforeUnmount(() => {
  if (import.meta.server) return
  document.removeEventListener('keydown', onKey)
  document.documentElement.style.overflow = ''
  if (atraso) clearTimeout(atraso)
  vigia?.disconnect()
  fechar()
})

// os desenhos das opções: traço simples, um por resposta
const ICONES: Record<string, string> = {
  moeda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.6 0-2.7.8-2.7 2s1.1 1.7 2.7 2c1.6.3 2.7.9 2.7 2.1s-1.2 1.9-2.7 1.9c-1.2 0-2.2-.5-2.7-1.3M12 6.5v1.5M12 16v1.5',
  linhas: 'M3 17l5-5 4 3 9-9M3 20h18',
  leque: 'M3 12h3M6 12c4-1 8-5 15-7M6 12c5 0 10 0 15-1M6 12c4 1 8 4 15 7',
  pecas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  conversa: 'M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.4-4.7A9 9 0 1 1 21 11.5ZM8 10h8M8 14h5',
  sino: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 21h4',
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
}
</script>

<template>
  <Teleport to="body">
    <Transition name="aqz">
      <div
        v-if="aberto" ref="cardRef" class="aqz" :class="{ 'aqz--azul': noResultado }"
        role="dialog" aria-modal="true" :aria-labelledby="tituloId" tabindex="-1" @scroll.passive="aoRolar"
      >
        <!-- o topo: a marca, o andamento e o "Sair" -->
        <header class="aqz__topo" :class="{ 'aqz__topo--rolou': rolou }">
          <span class="aqz__marca"><MarcaAportou :altura="26" :sobre="noResultado ? 'azul' : 'claro'" rotulo="Aportou" /></span>
          <!-- o andamento conta só as perguntas (10/12/2026): "Passo 1 de 6" desmentia o "3 perguntas" do pé -->
          <div v-if="passo.tipo === 'pergunta'" class="aqz__andamento">
            <span class="aqz__passo-n">Pergunta {{ indice + 1 }} de {{ totalDePerguntas }}</span>
            <span class="aqz__barra" role="progressbar" aria-valuemin="0" :aria-valuemax="totalDePerguntas" :aria-valuenow="indice + 1" :aria-label="`Pergunta ${indice + 1} de ${totalDePerguntas}`">
              <span v-for="n in totalDePerguntas" :key="n" class="aqz__seg" :class="{ 'aqz__seg--feito': n <= indice + 1 }" />
            </span>
          </div>
          <span class="aqz__sair-lugar">
            <button type="button" class="aqz__sair" :aria-label="checkoutWhatsapp ? 'Voltar à assinatura' : 'Sair do quiz e voltar para a página anterior'" @click="fechar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
              <span class="aqz__sair-t">{{ checkoutWhatsapp ? 'Voltar' : 'Sair' }}</span>
            </button>
          </span>
        </header>

        <Transition :name="indo === 'frente' ? 'aqz-frente' : 'aqz-tras'" mode="out-in" @after-enter="entrou">
          <!-- uma pergunta -->
          <section v-if="passo.tipo === 'pergunta'" :key="`p-${indice}`" class="aqz__passo aqz__perg">
            <div v-if="indice > 0" class="aqz__voltar"><NuLinkSeta seta="voltar" tom="tinta" @click="voltar">Voltar</NuLinkSeta></div>
            <div class="aqz__chamada">
              <h1 :id="tituloId" ref="tituloRef" class="aqz__titulo" tabindex="-1">{{ passo.pergunta.titulo }}</h1>
              <ChatFigurinha breve v-if="passo.pergunta.id === 'bancos'" :key="marcados(passo.pergunta).length"
                :chave="marcados(passo.pergunta).length ? 'joinha' : 'oi'" :tamanho="88" aria-hidden="true" />
              <ChatFigurinha breve v-else-if="passo.pergunta.id === 'ver'" chave="pensando" :tamanho="88" aria-hidden="true" />
            </div>
            <p v-if="passo.pergunta.sub" class="aqz__sub">{{ passo.pergunta.sub }}</p>

            <ConversaAportou v-if="passo.pergunta.id === 'chamar'" class="aqz__conversa" :assunto="retrato" compacta />

            <!-- os bancos: os logos -->
            <template v-if="passo.pergunta.forma === 'bancos'">
              <div class="aqz__bancos">
                <button
                  v-for="(o, i) in passo.pergunta.opcoes" :style="{ '--ordem': i }" :key="o.id" type="button" class="aqz__banco"
                  :class="{ 'aqz__banco--sim': marcados(passo.pergunta).includes(o.id), 'aqz__banco--outro': !instituicao(o.id) }"
                  :aria-pressed="marcados(passo.pergunta).includes(o.id)"
                  @click="escolher(passo.pergunta, o)"
                >
                  <span v-if="instituicao(o.id)" class="aqz__logo"><ClienteInstLogo :inst="instituicao(o.id)!" :size="36" /></span>
                  <span v-else class="aqz__logo aqz__logo--outro" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
                  </span>
                  <span class="aqz__banco-nome">{{ o.t }}</span>
                  <span v-if="instituicao(o.id)" class="aqz__marca-v" aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  </span>
                </button>
              </div>
              <p class="aqz__seguro">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                <span>Só leitura, pelo Open Finance.<span class="aqz__so-pc"> A Aportou não mexe no seu dinheiro.</span></span>
              </p>
              <div class="aqz__acoes">
                <NuBotaoSeta largo :disabled="!marcados(passo.pergunta).length" @click="avancar">{{ rotuloDosBancos(marcados(passo.pergunta)) }}</NuBotaoSeta>
                <p class="aqz__nota">Conexão após a assinatura.</p>
              </div>
            </template>

            <!-- a lista: escolha única, avança sozinha -->
            <template v-else>
              <div class="aqz__lista">
                <button
                  v-for="(o, i) in opcoesNaOrdem(passo.pergunta, origem, interesse)" :style="{ '--ordem': i }" :key="o.id" type="button" class="aqz__opcao"
                  :class="{ 'aqz__opcao--sim': marcados(passo.pergunta).includes(o.id) }"
                  :aria-pressed="marcados(passo.pergunta).includes(o.id)"
                  @click="escolher(passo.pergunta, o)"
                >
                  <span class="aqz__opcao-icone" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="ICONES[o.icone ?? ''] ?? ''" /></svg>
                  </span>
                  <span class="aqz__opcao-txt">
                    <span v-if="passo.pergunta.id === 'ver' && (interesse ? o.id === interesse : pelosCenarios && o.id === 'risco')" class="aqz__veio">Você veio por aqui</span>
                    <span class="aqz__opcao-t">{{ o.t }}</span>
                    <span v-if="o.d" class="aqz__opcao-d">{{ o.d }}</span>
                  </span>
                  <svg class="aqz__opcao-seta" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                </button>
              </div>
              <p v-if="passo.pergunta.id === 'chamar'" class="aqz__nota aqz__nota--pe">Você autoriza os avisos depois.</p>
            </template>
          </section>

          <!-- o resultado e a oferta -->
          <section v-else-if="passo.tipo === 'resultado'" :key="`r-${indice}`" class="aqz__res">
            <div class="aqz__ceu">
              <span class="aqz__brilho aqz__brilho--1" aria-hidden="true" />
              <span class="aqz__brilho aqz__brilho--2" aria-hidden="true" />
              <div class="aqz__ceu-miolo">
                <span class="aqz__juntos">
                  <ChatFigurinha breve chave="piscadinha" :tamanho="54" aria-hidden="true" />
                  <span v-if="logosDoTopo.length" class="aqz__juntos-logos" aria-hidden="true">
                    <span v-for="b in logosDoTopo" :key="b.slug" class="aqz__logo aqz__logo--anel"><ClienteInstLogo :inst="b" :size="32" /></span>
                  </span>
                  {{ linhaDosBancos(respostas) }}
                </span>
                <h1 :id="tituloId" ref="tituloRef" class="aqz__titulo aqz__titulo--ceu" tabindex="-1">{{ tituloDoRetrato(retrato) }}</h1>
                <p class="aqz__sub aqz__sub--ceu">Assine e conecte o banco para ver seus dados.</p>
              </div>
            </div>

            <div class="aqz__res-cols">
              <AssinaturaQuizRetrato class="aqz__retrato" :retrato="retrato" :aviso="aviso" :conversa="respostas.chamar?.[0] === 'whatsapp'" :bancos="bancosMarcados" />

              <section class="aqz__oferta" aria-label="A oferta">
                <template v-if="primeiraAssinatura">
                  <h2 class="aqz__oferta-titulo">{{ respostas.chamar?.[0] === 'diario' ? 'Receba o resumo por e-mail' : 'Leve sua carteira para o WhatsApp' }}</h2>
                  <p class="aqz__oferta-depois">{{ DIAS_GRATIS }} dias grátis, depois {{ PRECO_MENSAL }} por mês. Cartão no início. Cancele antes do fim do teste para evitar a cobrança.</p>
                </template>
                <template v-else>
                  <div class="aqz__oferta-topo">
                    <span class="aqz__oferta-grande">{{ PRECO_MENSAL }}</span>
                    <span class="aqz__oferta-depois">por mês, cobrado hoje no cartão</span>
                  </div>
                  <div class="aqz__fio" />
                </template>
                <div :ref="vigiarBotaoDaOferta" class="aqz__oferta-botao">
                  <NuBotaoSeta largo :loading="abrindo" @click="irParaPagamento">{{ abrindo ? 'Abrindo' : primeiraAssinatura ? 'Seguir para assinatura' : `Assinar por ${PRECO_MENSAL}/mês` }}</NuBotaoSeta>
                </div>
                <p v-if="erro" class="aqz__erro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ erro }}</span></p>
                <p v-if="!primeiraAssinatura" class="aqz__oferta-letra">Cancele quando quiser, em Conta.</p>
                <button type="button" class="aqz__agora-nao" @click="fechar">Agora não</button>
              </section>
            </div>

            <div class="aqz__res-pe">
              <span>Mudar as respostas: <button type="button" class="aqz__link" @click="mudarRespostas">voltar à pergunta {{ passoDaUltimaPergunta }}</button></span>
              <span class="aqz__so-pc">A Aportou não é corretora e não recomenda compra ou venda.</span>
            </div>
          </section>

          <!-- a conta: só para quem chega sem ela, antes do resultado -->
          <section v-else-if="passo.tipo === 'conta'" :key="`c-${indice}`" class="aqz__passo aqz__estreito">
            <div class="aqz__voltar"><NuLinkSeta seta="voltar" tom="tinta" :disabled="cad.enviando.value" @click="voltar">Voltar</NuLinkSeta></div>
            <template v-if="cad.etapa.value === 'contato'">
              <div class="aqz__chamada">
                <h1 :id="tituloId" ref="tituloRef" class="aqz__titulo" tabindex="-1">{{ tituloDaConta(respostas) }}</h1>
                <ChatFigurinha breve chave="quase_la" :tamanho="72" aria-hidden="true" />
              </div>
              <p class="aqz__sub">Crie uma conta grátis para ver o exemplo.</p>
              <LoginSocial
                v-if="socialNoQuiz" class="aqz__social" divisor="ou com o e-mail" :disabled="cad.enviando.value"
                @google="entrarSocial('google', $event)" @apple="entrarSocial('apple', $event)" @error="erroDoSocial = true; cad.erro.value = $event"
              />
              <form class="aqz__form" @submit.prevent="pedirCodigo">
                <LoginContato id="aqz-email" ref="contatoRef" v-model="email" :erro="campoComErro" :disabled="cad.enviando.value"
                  :aria-describedby="cad.erro.value ? 'aqz-erro-contato' : undefined" @update:model-value="cad.erro.value = null" />
                <input v-model="isca" class="aqz__isca" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
                <p v-if="cad.erro.value" id="aqz-erro-contato" class="aqz__erro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ cad.erro.value }}</span></p>
                <NuBotaoSeta type="submit" variante="carvao" largo class="aqz__enviar" :loading="cad.enviando.value">{{ cad.enviando.value ? 'Enviando o código' : 'Receber código' }}</NuBotaoSeta>
              </form>
              <div class="aqz__plano">
                <strong>Para conectar seu banco</strong>
                <p>Primeira assinatura com cartão. {{ DIAS_GRATIS }} dias grátis, depois <span class="aqz__preco">{{ PRECO_MENSAL }}/mês</span>. Cancele antes do fim do teste para não pagar.</p>
              </div>
              <p class="aqz__miudo">Ao continuar, você aceita os <NuxtLink to="/institucional/terms" target="_blank">Termos</NuxtLink> e a <NuxtLink to="/institucional/privacy" target="_blank">Privacidade</NuxtLink>.</p>
            </template>
            <template v-else>
              <div class="aqz__chamada">
                <h1 :id="tituloId" ref="tituloRef" class="aqz__titulo" tabindex="-1">Confira o seu e-mail.</h1>
                <ChatFigurinha breve chave="de_olho" :tamanho="72" aria-hidden="true" />
              </div>
              <p class="aqz__sub">Enviamos o código para <strong>{{ cad.contato.value }}</strong>. Ele vale por 10 minutos.</p>
              <div class="aqz__form">
                <LoginCodigo :key="Number(cad.reenviando.value)" :verifying="cad.enviando.value" :error="cad.erro.value"
                  @editar="cad.erro.value = null" @submit="confirmarCodigo" />
                <p v-if="cad.erro.value" class="aqz__erro" role="alert">{{ cad.erro.value }}</p>
                <p v-else-if="cad.enviando.value" class="aqz__nota" role="status">{{ cad.reenviando.value ? 'Reenviando…' : 'Confirmando…' }}</p>
              </div>
              <LoginReenvio class="aqz__links" :espera="cad.reenviarEm.value" :ocupado="cad.enviando.value"
                @trocar="trocarEmail" @reenviar="cad.reenviar('/assinar')" />
            </template>
          </section>

          <!-- Dados do titular. O aviso acompanha somente o campo de celular. -->
          <section v-else key="dados" class="aqz__passo aqz__estreito">
            <div v-if="!checkoutWhatsapp" class="aqz__voltar"><NuLinkSeta seta="voltar" tom="tinta" @click="voltar">Voltar</NuLinkSeta></div>
            <h1 :id="tituloId" ref="tituloRef" class="aqz__titulo" tabindex="-1">{{ checkoutWhatsapp ? 'Dados do titular' : 'Confirme os seus dados.' }}</h1>
            <p v-if="checkoutWhatsapp" class="aqz__sub">Confira os dados que faltam. Você verá as condições finais antes de assinar.</p>

            <!-- a conta acabou de nascer: espera o snapshot dizer o que falta -->
            <div v-if="relendo" class="aqz__conferindo" role="status">Conferindo os seus dados</div>

            <form v-else-if="precisaDosDados" class="aqz__form" @submit.prevent="enviarDados">
              <template v-if="falta.cpf">
                <label class="aqz__rotulo" for="aqz-cpf">CPF</label>
                <input id="aqz-cpf" :value="cpf" class="aqz__campo" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" required aria-describedby="aqz-cpf-porque" @input="cpf = formatarCpf(($event.target as HTMLInputElement).value)">
                <span id="aqz-cpf-porque" class="aqz__porque">{{ primeiraAssinatura ? 'Um teste grátis por CPF.' : 'Usado para identificar o titular da assinatura.' }}</span>
              </template>
              <template v-if="falta.email">
                <label class="aqz__rotulo" :class="{ 'aqz__rotulo--depois': falta.cpf }" for="aqz-email-real">{{ falta.relay ? 'O seu e-mail de verdade' : 'E-mail' }}</label>
                <input id="aqz-email-real" v-model="emailReal" class="aqz__campo" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com" required aria-describedby="aqz-email-porque">
                <span id="aqz-email-porque" class="aqz__porque">{{ falta.relay ? 'O da Apple fica oculto. ' : '' }}Por onde chegam os avisos da Aportou.</span>
              </template>
              <template v-if="falta.celular">
                <label class="aqz__rotulo" :class="{ 'aqz__rotulo--depois': falta.cpf || falta.email }" for="aqz-cel">Celular</label>
                <input id="aqz-cel" :value="celular" class="aqz__campo" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(11) 98765-4321" required aria-describedby="aqz-cel-porque" @input="celular = formatarCelular(($event.target as HTMLInputElement).value)">
                <span id="aqz-cel-porque" class="aqz__porque">{{ TEXTO_ACEITE_WHATSAPP }}</span>
              </template>
              <p v-if="erroDados || erro" class="aqz__erro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ erroDados || erro }}</span></p>
              <NuBotaoSeta type="submit" largo class="aqz__enviar" :loading="abrindo" :disabled="!dadosProntos">{{ abrindo ? 'Abrindo…' : checkoutWhatsapp ? 'Ir para o pagamento' : 'Continuar' }}</NuBotaoSeta>
            </form>

            <!-- nada falta (a conta já tinha tudo): só o botão -->
            <div v-else class="aqz__form">
              <p v-if="erro" class="aqz__erro" role="alert"><svg class="aqz__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><span>{{ erro }}</span></p>
              <NuBotaoSeta largo class="aqz__enviar" :loading="abrindo" @click="abrirPagamento">{{ abrindo ? 'Abrindo…' : checkoutWhatsapp ? 'Ir para o pagamento' : 'Continuar' }}</NuBotaoSeta>
            </div>
          </section>
        </Transition>

        <footer v-if="!noResultado && !checkoutWhatsapp" class="aqz__pe">
          <span>Enter continua · Esc sai</span>
          <span>A Aportou não é corretora e não recomenda compra ou venda.</span>
        </footer>

        <!-- a oferta presa no pé do resultado, enquanto o botão do cartão não está à vista -->
        <Transition name="aqz-fixa">
          <div v-if="barraDaOferta" class="aqz__fixa">
            <div class="aqz__fixa-miolo">
              <p v-if="primeiraAssinatura" class="aqz__fixa-t">{{ DIAS_GRATIS }} dias grátis, depois {{ PRECO_MENSAL }}/mês. Cartão no início.</p>
              <p v-else class="aqz__fixa-t"><strong>{{ PRECO_MENSAL }}</strong> por mês, cobrado hoje no cartão</p>
              <NuBotaoSeta largo :loading="abrindo" @click="irParaPagamento">{{ abrindo ? 'Abrindo' : primeiraAssinatura ? 'Seguir para assinatura' : `Assinar por ${PRECO_MENSAL}/mês` }}</NuBotaoSeta>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* a tela inteira, no creme da página; ela mesma rola (o topo fica preso em cima) */
.aqz {
  --aqz-topo: 76px;
  --nu-page: var(--nu-hn-papel);
  --nu-ink: var(--nu-hn-tinta);
  --nu-gray: var(--nu-hn-cinza-2);
  --nu-line-2: var(--nu-hn-fio-2);
  --nu-band: var(--nu-hn-painel);
  position: fixed; inset: 0; z-index: 1000; display: flex; flex-direction: column;
  scroll-padding: calc(var(--aqz-topo) + 12px) 0 110px; max-height: 100dvh;
  overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; outline: none;
  background: var(--nu-page); color: var(--nu-ink); font-variant-numeric: tabular-nums;
  /* A base é opaca desde o primeiro quadro. Só o conteúdo entra em movimento. */
}

/* o topo: a marca (200px), o andamento no meio, o "Sair" (200px) */
.aqz__topo {
  position: sticky; top: 0; z-index: 3; flex: none; height: var(--aqz-topo); box-sizing: border-box;
  display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 40px;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.aqz__topo--rolou { background: color-mix(in srgb, var(--nu-page) 92%, transparent); box-shadow: 0 1px 0 var(--nu-line-2); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.aqz--azul .aqz__topo { color: var(--nu-white); }
.aqz--azul .aqz__topo--rolou { background: color-mix(in srgb, var(--nu-blue-deep) 90%, transparent); box-shadow: none; }
.aqz__marca { width: 200px; display: flex; color: var(--nu-ink); }
.aqz--azul .aqz__marca { color: var(--nu-white); }
.aqz__andamento { display: flex; align-items: center; gap: 12px; }
.aqz__passo-n { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); white-space: nowrap; }
.aqz__barra { display: flex; gap: 4px; width: 220px; }
.aqz__seg { flex: 1; height: 4px; border-radius: var(--nu-r-pill); background: var(--nu-line-2); transition: background-color var(--nu-dur-lenta) var(--nu-ease-cor); }
.aqz__seg::after { content: ''; display: block; height: 100%; border-radius: inherit; background: var(--nu-blue); transform: scaleX(0); transform-origin: left; }
.aqz__seg--feito::after { transform: scaleX(1); }
.aqz--azul .aqz__seg { background: var(--nu-white-30); }
.aqz--azul .aqz__seg--feito { background: var(--nu-white); }
.aqz__sair-lugar { width: 200px; display: flex; justify-content: flex-end; }
.aqz__sair {
  display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 16px 0 12px; box-sizing: border-box;
  border: 1px solid var(--nu-line); border-radius: var(--nu-r-pill); background: var(--nu-white); color: var(--nu-ink);
  font-family: inherit; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.aqz__sair:hover { background: var(--nu-row-hover); }
.aqz__sair:active { transform: scale(.96); }
.aqz__sair:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.aqz--azul .aqz__sair { border-color: var(--nu-white-30); background: var(--nu-white-14); color: var(--nu-white); }
.aqz--azul .aqz__sair:hover { background: var(--nu-white-20); }
.aqz--azul .aqz__sair:focus-visible { outline-color: var(--nu-white); }

/* um passo: a coluna de 760 no meio, o título centrado */
.aqz__passo { flex: 1 0 auto; display: flex; flex-direction: column; width: min(760px, calc(100% - 48px)); margin: clamp(32px, 9vh, 120px) auto 0; padding-bottom: 72px; }
.aqz__estreito { width: min(480px, calc(100% - 48px)); }
.aqz__perg { text-align: center; }
.aqz__voltar { display: flex; margin-bottom: 16px; font-size: 15px; }
.aqz__perg .aqz__voltar { justify-content: center; }
.aqz__titulo { margin: 0; color: inherit; font-size: clamp(32px, 4vw, 48px); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.04; text-wrap: balance; animation: aqz-entra 420ms var(--nu-ease-saida) backwards; }
.aqz__titulo:focus { outline: none; }
.aqz__sub { margin: 14px 0 0; color: var(--nu-gray); font-size: 19px; font-weight: var(--nu-w-texto); line-height: 1.45; }

/* os bancos: quatro por linha, 64px, o anel cobalto de 2px no marcado */
.aqz__bancos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 36px; text-align: left; }
.aqz__banco, .aqz__opcao {
  border: 0; background: var(--nu-white); color: var(--nu-ink); font-family: inherit; cursor: pointer; text-align: left;
  box-shadow: inset 0 0 0 1px var(--nu-line-2);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-media) var(--nu-ease-saida);
}
.aqz__banco { display: flex; align-items: center; gap: 12px; height: 64px; padding: 0 14px 0 12px; border-radius: 16px; font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); }
.aqz__banco--outro { color: var(--nu-gray); padding-left: 14px; }
@media (hover: hover) {
  .aqz__banco:hover, .aqz__opcao:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1px var(--nu-borda-campo), var(--nu-shadow-card); }
}
.aqz__banco:active, .aqz__opcao:active { transform: scale(.99); transition-duration: var(--nu-dur-rapida); }
.aqz__banco:focus-visible, .aqz__opcao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.aqz__banco--sim, .aqz__banco--sim:hover, .aqz__opcao--sim, .aqz__opcao--sim:hover { box-shadow: inset 0 0 0 2px var(--nu-blue), 0 10px 24px -16px var(--nu-blue); }
/* os logos em círculo, com o anel da borda */
.aqz__logo { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: 50%; overflow: hidden; background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-line-2); }
.aqz__logo :deep(.cil) { border: 0; border-radius: 50% !important; }
.aqz__logo--outro { box-sizing: border-box; width: 34px; height: 34px; border: 1px dashed var(--nu-line); background: transparent; box-shadow: none; color: var(--nu-gray); }
.aqz__banco-nome { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* o visto da escolha múltipla */
.aqz__marca-v {
  display: grid; place-items: center; width: 22px; height: 22px; flex: none; box-sizing: border-box; border-radius: 50%;
  border: 1.5px solid var(--nu-line); color: transparent;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), color var(--nu-dur-rapida) var(--nu-ease-cor), border-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.aqz__marca-v svg { transform: scale(.6); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.aqz__banco--sim .aqz__marca-v { border-color: var(--nu-blue); background: var(--nu-blue); color: var(--nu-white); }
.aqz__banco--sim .aqz__marca-v svg { transform: none; }

.aqz__seguro { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 20px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }
.aqz__seguro svg { flex: none; color: var(--nu-green); }
.aqz__acoes { width: min(380px, 100%); margin: 32px auto 0; }
.aqz__nota { margin: 14px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); text-align: center; }
.aqz__nota--pe { margin-top: 24px; font-size: var(--nu-fs-sm); }

/* a lista da escolha única: o ícone, o título, a linha e a seta */
.aqz__lista { display: flex; flex-direction: column; gap: 10px; width: min(560px, 100%); margin: 32px auto 0; }
.aqz__opcao { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 72px; padding: 12px 18px 12px 14px; box-sizing: border-box; border-radius: 18px; }
.aqz__opcao-icone {
  display: grid; place-items: center; width: 44px; height: 44px; flex: none; border-radius: 14px; background: var(--nu-band); color: var(--nu-ink);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.aqz__opcao--sim .aqz__opcao-icone { background: var(--nu-blue); color: var(--nu-white); }
.aqz__opcao-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.aqz__opcao-t { font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); line-height: 1.25; }
.aqz__opcao-d { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.35; }
.aqz__opcao-seta { flex: none; color: var(--nu-gray); }
.aqz__opcao--sim .aqz__opcao-seta { color: var(--nu-blue); }
/* quem veio pelo convite dos cenários: a opção de onde veio ganha a etiqueta (11/12/2026) */
.aqz__veio {
  align-self: flex-start; margin-bottom: 2px; padding: 2px 8px; border-radius: 999px;
  background: color-mix(in srgb, var(--nu-blue) 12%, transparent); color: var(--nu-blue);
  font-size: 11px; font-weight: var(--nu-w-medio); letter-spacing: .02em; line-height: 1.5;
}
/* o pé: o atalho e a frase legal */
.aqz__pe { flex: none; display: flex; justify-content: space-between; gap: 24px; padding: 0 40px 24px; color: var(--nu-placeholder); font-size: 13px; font-weight: var(--nu-w-texto); }

/* ——— o resultado ——— */
.aqz__res { flex: 1 0 auto; display: flex; flex-direction: column; margin-top: calc(-1 * var(--aqz-topo)); padding-bottom: 28px; }
/* o céu cobalto: começa por baixo do topo e o cartão sobe por cima dele */
.aqz__ceu { position: relative; overflow: hidden; padding: calc(var(--aqz-topo) + 22px) 0 168px; background: var(--nu-hn-ceu-manha); background-size: 100% 155%; color: var(--nu-white); }
.aqz__brilho { display: none; position: absolute; border-radius: 50%; pointer-events: none; background: radial-gradient(closest-side, var(--nu-chat-luz-2), transparent); opacity: .8; }
.aqz__brilho--1 { right: -140px; top: -240px; width: 700px; height: 520px; }
.aqz__brilho--2 { left: -200px; bottom: -260px; width: 600px; height: 440px; opacity: .65; }
.aqz__ceu-miolo { position: relative; width: min(1080px, calc(100% - 48px)); margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
.aqz__juntos { display: flex; align-items: center; gap: 12px; color: var(--nu-blue-on-blue-2); font-size: 17px; font-weight: var(--nu-w-medio); }
.aqz__juntos-logos { display: flex; gap: 4px; }
.aqz__logo--anel { width: 32px; height: 32px; box-shadow: 0 0 0 1.5px var(--nu-white-60); }
.aqz__titulo--ceu { font-size: clamp(38px, 5vw, 64px); letter-spacing: -0.04em; line-height: 1.02; text-shadow: 0 18px 50px color-mix(in srgb, var(--nu-blue-deep) 50%, transparent); }
.aqz__sub--ceu { margin: 0; color: var(--nu-blue-pale); font-size: clamp(15px, 1.5vw, 20px); font-weight: var(--nu-w-texto); }

.aqz__res-cols { position: relative; width: min(1080px, calc(100% - 48px)); margin: -136px auto 0; display: flex; gap: 20px; align-items: stretch; }
.aqz__retrato { flex: 1; animation: aqz-entra 420ms var(--nu-ease-saida) 200ms backwards; }
.aqz__oferta {
  width: 380px; flex: none; box-sizing: border-box; display: flex; flex-direction: column; gap: 18px; padding: 30px 30px 24px;
  border-radius: 24px; background: var(--nu-white); box-shadow: var(--nu-shadow-float);
  animation: aqz-entra 420ms var(--nu-ease-saida) 160ms backwards;
}
.aqz__oferta-topo { display: flex; flex-direction: column; gap: 4px; }
.aqz__oferta-titulo { margin: 0; font-size: 28px; line-height: 1.12; font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); text-wrap: balance; }
.aqz__oferta-botao { display: flex; flex-direction: column; }
/* a oferta presa no pé: a mesma frase e o mesmo botão, enquanto o cartão está fora da tela */
.aqz__fixa {
  position: sticky; bottom: 0; z-index: 3; flex: none; box-sizing: border-box;
  padding: 12px 20px calc(12px + env(safe-area-inset-bottom, 0px));
  background: color-mix(in srgb, var(--nu-page) 94%, transparent); box-shadow: 0 -1px 0 var(--nu-line-2);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
}
.aqz__fixa-miolo { width: min(380px, 100%); margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
.aqz__fixa-t { margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); text-align: center; }
.aqz__fixa-t strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.aqz-fixa-enter-active, .aqz-fixa-leave-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-cor); }
.aqz-fixa-enter-from, .aqz-fixa-leave-to { opacity: 0; transform: translateY(12px); }
.aqz__oferta-grande { font-size: 48px; line-height: 1; font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); }
.aqz__oferta-depois { color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); }
.aqz__fio { height: 1px; background: var(--nu-line-2); }
.aqz__oferta-letra { margin: -4px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.45; text-align: center; }
.aqz__agora-nao, .aqz__link {
  border: 0; padding: 0; background: none; font-family: inherit; cursor: pointer;
  color: var(--nu-gray); font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-color: var(--nu-line); text-underline-offset: 3px;
}
.aqz__agora-nao { align-self: center; min-height: 32px; font-size: 15px; }
.aqz__link { font-size: inherit; }
.aqz__agora-nao:hover, .aqz__link:hover { color: var(--nu-ink); }
.aqz__agora-nao:focus-visible, .aqz__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 4px; }
.aqz__res-pe { width: min(1080px, calc(100% - 48px)); margin: 28px auto 0; display: flex; justify-content: space-between; gap: 24px; color: var(--nu-placeholder); font-size: 13px; font-weight: var(--nu-w-texto); }

/* ——— a conta e os dados ——— */
.aqz__estreito .aqz__titulo { font-size: clamp(30px, 3.4vw, 40px); }
.aqz__estreito .aqz__sub { font-size: 17px; }
.aqz__social { margin-top: 24px; }
.aqz__social + .aqz__form { margin-top: 16px; }
.aqz__form { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; }
.aqz__rotulo { color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.aqz__rotulo--depois { margin-top: 12px; }
/* o campo da Aportou: hover escurece a borda; o foco acende o anel de 3px, que aperta de 4 para 1px */
.aqz__campo {
  width: 100%; min-width: 0; scroll-margin-block: 12px;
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
.aqz__porque { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.4; }
.aqz__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
.aqz__enviar { margin-top: 16px; }
.aqz__conferindo { margin-top: 24px; color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); animation: aqz-respira var(--nu-dur-respiro) var(--nu-ease-cor) infinite alternate; }
@keyframes aqz-respira { to { opacity: .45; } }
/* o erro: a frase com o ícone, no vermelho, entrando com fade */
.aqz__erro {
  display: flex; align-items: flex-start; gap: 6px; margin: 4px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45;
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) both;
}
.aqz__oferta .aqz__erro { margin: -6px 0 0; }
.aqz__erro-icone { flex: none; margin-top: 1px; }
.aqz__miudo { margin: 16px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.aqz__miudo a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.aqz__links { margin-top: 16px; }

@keyframes aqz-entra { from { opacity: 0; transform: translateY(10px); } }

.aqz__conversa { width: min(560px, 100%); margin: 18px auto 0; }
.aqz__conversa + .aqz__lista { margin-top: 16px; }
.aqz__plano { margin: 24px 0 0; padding-top: 16px; border-top: 1px solid var(--nu-line-2); font-size: 14px; line-height: 1.4; color: var(--nu-gray); }
.aqz__preco { white-space: nowrap; }
.aqz__plano strong { color: var(--nu-ink); font-weight: 600; }
.aqz__plano p { margin: 5px 0 0; }
.aqz :is(a, button, input):focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.aqz__sub, .aqz__opcao-txt { min-width: 0; overflow-wrap: anywhere; }
.aqz .aqz__titulo { font-family: var(--nu-hn-serifa); font-weight: 300; line-height: 1.06; letter-spacing: -.025em; text-wrap: balance; }
.aqz__banco, .aqz__opcao { border-radius: 10px; }
.aqz :deep(.nbs) { border-radius: 7px; }
@media (max-width: 380px) {
  .aqz .aqz__barra { width: 50px; }
  .aqz :deep(.nbs__txt) { font-size: 15px; white-space: normal; }
  .aqz .aqz__banco { gap: 6px; padding-inline: 7px; font-size: 14px; }
  .aqz .aqz__conversa + .aqz__lista .aqz__opcao { gap: 6px; padding: 8px; min-height: 58px; }
  .aqz__conversa + .aqz__lista .aqz__opcao-icone { width: 30px; height: 34px; }
  .aqz__conversa + .aqz__lista .aqz__opcao-t { font-size: 15px; }
  .aqz .aqz__conversa { margin-top: 12px; }
}
@media (max-width: 640px) {
  .aqz .aqz__titulo { font-size: 34px; }
  .aqz__conversa + .aqz__lista .aqz__opcao { padding: 9px 12px; min-height: 64px; gap: 10px; }
}
.aqz__chamada { display: flex; align-items: center; gap: 10px; justify-content: space-between; }
.aqz__chamada .aqz__titulo { min-width: 0; overflow-wrap: anywhere; }
.aqz__perg .aqz__chamada { justify-content: center; }
@media (max-width: 640px) {
  .aqz__perg .aqz__chamada { justify-content: space-between; }
  .aqz__chamada :deep(.cfg) { width: clamp(54px, 17vw, 72px); height: auto; aspect-ratio: 1; }
  .aqz__chamada .aqz__titulo { font-size: clamp(27px, 7.6vw, 34px); }
  .aqz__estreito .aqz__chamada :deep(.cfg) { width: 54px; }
}
@media (prefers-reduced-motion: no-preference) {
  .aqz__seg::after { transition: transform .36s var(--nu-ease-saida); }
  .aqz__opcao, .aqz__banco, .aqz__form {
    animation: aqz-opcoes .32s var(--nu-ease-saida) backwards;
    animation-delay: calc(35ms + var(--ordem, 0) * 32ms);
  }
  .aqz__banco { animation-delay: calc(var(--ordem) * 16ms); }
  .aqz__banco--sim .aqz__marca-v, .aqz__opcao--sim .aqz__opcao-icone { animation: aqz-marcou .28s var(--nu-ease-saida); }
  .aqz__chamada :deep(.cfg), .aqz__juntos :deep(.cfg) { animation: aqz-reacao .5s var(--nu-ease-saida) backwards; }
}
@keyframes aqz-opcoes { from { opacity: 0; transform: translateY(14px); } }
@keyframes aqz-marcou { 0% { transform: scale(.78); } 55% { transform: scale(1.18); } }
@keyframes aqz-reacao {
  0% { transform: scale(.6) rotate(-12deg); opacity: 0; }
  55% { transform: scale(1.13) rotate(5deg); }
  82% { transform: scale(.98) rotate(-2deg); }
}
/* as trocas de passo: o que sai some rápido; o que entra desliza 16px e assenta */
.aqz-frente-leave-active, .aqz-tras-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-cor); }
.aqz-frente-enter-active, .aqz-tras-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.aqz-frente-enter-from { opacity: 0; transform: translateX(16px); }
.aqz-frente-leave-to { opacity: 0; transform: translateX(-8px); }
.aqz-tras-enter-from { opacity: 0; transform: translateX(-16px); }
.aqz-tras-leave-to { opacity: 0; transform: translateX(8px); }
.aqz-leave-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }
.aqz-leave-to { opacity: 0; }

/* computador estreito: a oferta desce para baixo do retrato */
@media (max-width: 980px) {
  .aqz__res-cols { flex-direction: column; }
  .aqz__oferta { width: auto; }
}
/* tablet: o topo encolhe */
@media (max-width: 820px) {
  .aqz__marca, .aqz__sair-lugar { width: auto; }
  .aqz__barra { width: 120px; }
  .aqz__bancos { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
/* celular (Q1QuizPergunta_cel, Q1QuizResultado_cel): o título à esquerda, o botão no pé */
@media (max-width: 640px) {
  .aqz { --aqz-topo: 56px; }
  .aqz__topo { padding: 0 12px 0 20px; gap: 12px; }
  .aqz__marca :deep(svg) { height: 20px; width: auto; }
  .aqz__passo-n { font-size: 13px; }
  .aqz__barra { width: 96px; }
  .aqz__sair { width: 40px; padding: 0; justify-content: center; }
  .aqz__sair-t { display: none; }
  .aqz__pe, .aqz__so-pc { display: none; }
  .aqz__passo { width: auto; margin: 0; padding: 20px 20px 24px; }
  .aqz__perg { text-align: left; }
  .aqz__perg .aqz__voltar { justify-content: flex-start; }

  .aqz__sub { margin-top: 10px; font-size: var(--nu-fs-md); }
  .aqz__bancos { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 20px; }
  .aqz__banco { height: 56px; gap: 10px; padding: 0 12px 0 10px; font-size: 15px; }
  .aqz__logo { width: 32px; height: 32px; }
  .aqz__logo :deep(.cil) { width: 32px !important; height: 32px !important; }
  .aqz__seguro { justify-content: flex-start; margin-top: 16px; font-size: var(--nu-fs-sm); }
  .aqz__acoes { width: auto; margin: auto 0 0; padding-top: 20px; }
  .aqz__nota { font-size: var(--nu-fs-sm); }
  .aqz__lista { width: auto; margin-top: 22px; }
  .aqz__nota--pe { margin: auto 0 0; padding-top: 18px; }
  .aqz__ceu { padding: calc(var(--aqz-topo) + 18px) 0 96px; }
  .aqz__brilho--1 { right: -160px; top: -160px; width: 420px; height: 360px; }
  .aqz__brilho--2 { display: none; }
  .aqz__ceu-miolo { width: auto; padding: 0 20px; gap: 12px; }
  .aqz__juntos { font-size: 15px; }
  .aqz__logo--anel { width: 28px; height: 28px; }
  .aqz__logo--anel :deep(.cil) { width: 28px !important; height: 28px !important; }
  .aqz__res-cols { width: auto; margin: -72px 16px 0; gap: 16px; }
  .aqz__oferta { padding: 24px 20px 20px; }
  .aqz__oferta-grande { font-size: 40px; }
  .aqz__res-pe { width: auto; margin: 20px 20px 0; }
}
@media (max-width: 380px) {
  .aqz__banco { position: relative; }
  .aqz__banco .aqz__logo, .aqz__banco .aqz__logo :deep(.cil) { width: 28px !important; height: 28px !important; }
  .aqz__banco .aqz__marca-v { display: none; }
  .aqz__banco--sim .aqz__marca-v { display: grid; position: absolute; top: 3px; left: 2px; width: 16px; height: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .aqz-frente-enter-active, .aqz-frente-leave-active, .aqz-tras-enter-active, .aqz-tras-leave-active, .aqz-leave-active, .aqz-fixa-enter-active, .aqz-fixa-leave-active, .aqz__seg { transition: none; }
  .aqz, .aqz__titulo, .aqz__retrato, .aqz__oferta, .aqz__erro, .aqz__conferindo { animation: none; }
  .aqz__banco:hover, .aqz__opcao:hover, .aqz__banco:active, .aqz__opcao:active { transform: none; }
}
</style>
