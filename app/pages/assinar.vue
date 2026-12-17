<script setup lang="ts">
// /assinar — a oferta curta (S1Assinar, 07/12/2026): o céu cobalto com a
// frase, o cartão da oferta (3 dias grátis, depois R$ 19,99 por mês, três
// linhas do que vem, o botão e a letra), "Seu banco conecta?" com a ajuda no
// WhatsApp, duas perguntas e o pé. Substitui a página longa de 31/10/2026
// (AssinaturaVitrine, benefícios, bancos, antes e depois, MCP, perguntas e
// fecho). Plano único: R$ 19,99 por mês, 3 dias grátis, cartão na Stripe.
//
// O que cada um vê:
//  - deslogado: a oferta; o botão leva ao /login e volta aqui com ?continuar=1,
//    que segue direto para o Checkout (um clique só, mesmo com o login no meio);
//  - logado sem assinatura: o botão abre o Checkout (faltando CPF, celular ou
//    e-mail, o quiz abre no passo dos dados);
//  - logado com assinatura (teste, ativa, em carência): vai para a /carteira;
//  - logado com cobrança pendente: o botão leva ao portal da Stripe;
//  - ?cancelado=1 (voltou do Checkout sem assinar): uma nota gentil.
// Os links de fora continuam: ?quiz=1 (abre o quiz, origem em ?de=), ?dados=1
// (o quiz direto nos dados) e ?continuar=1.
//
// SSR com o snapshot da assinatura (useAssinaturaDaPagina) para o assinante
// sair daqui sem ver a oferta piscar. A rota é private/no-store (nuxt.config).
import { cancelouNoCheckout, DIAS_GRATIS, PRECO_MENSAL } from '~/utils/assinatura'
import { linkDoWhatsapp } from '~/utils/converse'
import { lembrarAssunto, perguntasSalvas } from '~/utils/jornadaAportou'
import { INSTITUICOES } from '~/content/instituicoes'

const route = useRoute()
const router = useRouter()
const { clearSession, isAuthenticated } = useAuthState()
const assinatura = useAssinatura()
const { abrindo, abrindoPortal, erro, erroPortal, primeiraAssinatura } = assinatura
const quiz = useQuizAssinatura()
const podeRetomar = ref(false)
function conferirRetomada() { podeRetomar.value = !!perguntasSalvas() }
onMounted(conferirRetomada)
watch(quiz.aberto, conferirRetomada)

// estado e hooks ANTES do 1º await (hook depois do await some em silêncio)
const continuar = route.query.continuar === '1'
const cancelado = cancelouNoCheckout(route.query)
function abrirQuizPelaUrl(): boolean {
  if (route.query.quiz !== '1') return false
  const de = typeof route.query.de === 'string' ? route.query.de.slice(0, 24) : 'link'
  const query = { ...route.query }
  if (de === 'whatsapp') lembrarAssunto(query.assunto)
  delete query.assunto
  delete query.quiz
  delete query.de
  void router.replace({ query })
  void nextTick(() => { quiz.abrir(de) })
  return true
}
// o "Conectar carteira" do topo, clicado já nesta página, não remonta a página
watch(() => route.query.quiz, () => { abrirQuizPelaUrl() })

onMounted(() => {
  // ?dados=1: o botão de fora (a /conta) ouviu cpf_necessario e mandou para cá
  if (route.query.dados === '1' && isAuthenticated.value) {
    const query = { ...route.query }
    delete query.dados
    void router.replace({ query })
    void nextTick(() => { void quiz.abrirNosDados('conta') })
    return
  }
  // ?quiz=1: o "Conectar carteira" de fora (a home, a folha da IA) já abre o
  // quiz, sem pedir um segundo toque nesta página. A origem vai em ?de=.
  if (abrirQuizPelaUrl()) return
  if (!continuar) return
  // tira o ?continuar da URL (voltar para cá não reabre o Checkout) e segue
  const query = { ...route.query }
  delete query.continuar
  void router.replace({ query })
  const s = assinatura.situacao.value
  if (isAuthenticated.value && (s === 'sem' || s === 'desconhecido')) {
    void assinatura.comecar().then((r) => { if (r === 'dados') void quiz.abrirNosDados('continuar') })
  }
})

const { sessaoMorta } = await useAssinaturaDaPagina()

if (sessaoMorta.value) clearSession()
else if (['teste', 'ativa', 'atrasada'].includes(assinatura.situacao.value)) {
  await navigateTo('/carteira', { replace: true })
}

const pendente = computed(() => assinatura.situacao.value === 'pendente')
const ocupado = computed(() => (pendente.value ? abrindoPortal.value : abrindo.value))
const erroVisivel = computed(() => (pendente.value ? erroPortal.value : erro.value))
const rotulo = computed(() => {
  if (pendente.value) return ocupado.value ? 'Abrindo o portal' : 'Atualizar o pagamento'
  if (ocupado.value) return 'Abrindo o pagamento'
  // o teste é só da primeira assinatura: quem já assinou não lê promessa de dias grátis
  return primeiraAssinatura.value ? `Começar os ${DIAS_GRATIS} dias grátis` : `Assinar por ${PRECO_MENSAL}/mês`
})
function clicar() {
  if (ocupado.value) return
  if (pendente.value) return void assinatura.gerenciar()
  // falta CPF, celular ou e-mail: o quiz abre no passo dos dados
  void assinatura.comecar().then((r) => { if (r === 'dados') void quiz.abrirNosDados('assinar') })
}

// os 2.000 cenários entram na oferta (11/12/2026): quem chega pelo "Testar a minha carteira em
// 2.000 cenários" lê aqui a mesma promessa. O preço e o teste não mudam.
const O_QUE_VEM = ['Sua carteira inteira, de todos os bancos', 'Testada em 2.000 cenários futuros', 'Perguntas e avisos de proventos no WhatsApp']
const VITRINE = ['nubank', 'itau', 'bradesco', 'bb', 'santander', 'inter']
const bancos = VITRINE.map((s) => INSTITUICOES.find((i) => i.slug === s)).filter((i): i is (typeof INSTITUICOES)[number] => !!i)
const NOMES_CURTOS: Record<string, string> = { bb: 'BB' }
const whatsapp = linkDoWhatsapp(undefined, 'Oi! Tenho uma dúvida sobre a assinatura da Aportou.')

usePageSeo({
  title: 'Assinatura: carteira dos seus bancos pelo Open Finance',
  description: 'Sua carteira de qualquer banco pelo Open Finance, testada em 2.000 cenários, com a IA que responde com os seus números. Só leitura, regulado pelo Banco Central.',
  path: '/assinar',
})
</script>

<template>
  <div class="asn">
    <section class="asn__ceu">
      <span class="asn__brilho asn__brilho--1" aria-hidden="true" />
      <span class="asn__brilho asn__brilho--2" aria-hidden="true" />
      <div class="asn__ceu-miolo">
        <h1 class="asn__titulo">
          <template v-if="pendente">A cobrança não passou.</template>
          <!-- a frase de quem chega com medo de a carteira não ser boa (11/12/2026, a entrevista do dono:
               "nao precisa mais ter inseguranca na propria carteira") -->
          <template v-else>Saiba se a sua carteira é <span class="asn__so">boa.<span class="asn__ponto" aria-hidden="true" /></span></template>
        </h1>
        <p class="asn__dek">
          <template v-if="pendente">Atualize o cartão e a sua carteira, os cenários e a IA voltam na hora.</template>
          <template v-else>Veja seus bancos juntos, simule 2.000 cenários e pergunte no WhatsApp quanto vai receber este mês.</template>
        </p>
      </div>
    </section>

    <section class="asn__oferta" aria-label="A oferta">
      <p v-if="cancelado && !pendente" class="asn__cancelado" role="status">Tudo bem: nada foi cobrado. Quando quiser, é só começar de novo.</p>
      <div class="asn__preco">
        <template v-if="pendente || !primeiraAssinatura">
          <span class="asn__grande">{{ PRECO_MENSAL }}</span>
          <span class="asn__depois">por mês</span>
        </template>
        <template v-else>
          <span class="asn__grande">{{ DIAS_GRATIS }} dias grátis</span>
          <span class="asn__depois">depois {{ PRECO_MENSAL }} por mês</span>
        </template>
      </div>
      <div class="asn__fio" />
      <ul class="asn__vem">
        <li v-for="v in O_QUE_VEM" :key="v">{{ v }}</li>
      </ul>
      <button v-if="podeRetomar && !pendente" type="button" class="asn__retomar" @click="quiz.abrir('retomar')">Continuar de onde parei</button>
      <NuBotaoSeta largo :loading="ocupado" @click="clicar">{{ rotulo }}</NuBotaoSeta>
      <p v-if="erroVisivel" class="asn__erro" role="alert">{{ erroVisivel }}</p>
      <p class="asn__letra">
        <template v-if="pendente">O portal é da Stripe. Nada muda na sua carteira.</template>
        <template v-else-if="primeiraAssinatura">Avisamos por e-mail na véspera. Cancele quando quiser.</template>
        <template v-else>Cobrança hoje, no cartão. Cancele quando quiser.</template>
      </p>
    </section>

    <div class="asn__baixo">
      <section class="asn__bancos" aria-labelledby="asn-bancos">
        <h2 id="asn-bancos" class="asn__h2">Seu banco conecta?</h2>
        <ul class="asn__logos">
          <li v-for="b in bancos" :key="b.slug" class="asn__banco">
            <span class="asn__logo"><ClienteInstLogo :inst="b" :size="48" /></span>
            <span class="asn__banco-nome">{{ NOMES_CURTOS[b.slug] ?? b.name }}</span>
          </li>
          <li class="asn__banco" aria-label="e mais 4">
            <span class="asn__logo asn__logo--mais" aria-hidden="true">+4</span>
            <span class="asn__banco-nome" aria-hidden="true">&nbsp;</span>
          </li>
        </ul>
        <p class="asn__ajuda">
          <span class="asn__ajuda-icone" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5Z" /></svg>
          </span>
          <span>Se a conexão falhar, a gente ajuda pelo <a v-if="whatsapp" :href="whatsapp" target="_blank" rel="noopener" class="asn__link">WhatsApp</a><template v-else>WhatsApp</template>.</span>
        </p>
      </section>

      <section class="asn__perguntas" aria-labelledby="asn-perguntas">
        <h2 id="asn-perguntas" class="asn__h2">Perguntas</h2>
        <div class="asn__faq">
          <details open class="asn__det">
            <summary class="asn__sum">Quanto custa?<svg class="asn__mais" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary>
            <p class="asn__resp">{{ PRECO_MENSAL }} por mês depois dos {{ DIAS_GRATIS }} dias grátis. Um teste por pessoa.</p>
          </details>
          <details class="asn__det">
            <summary class="asn__sum">Como cancelo?<svg class="asn__mais" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary>
            <p class="asn__resp">Em Conta, no portal da assinatura, quando quiser. Cancelou antes do fim do teste, não paga nada.</p>
          </details>
        </div>
      </section>
    </div>

    <div class="asn__pe">
      <nav class="asn__nav" aria-label="Ajuda">
        <NuxtLink to="/institucional/terms">Termos</NuxtLink>
        <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>
        <a v-if="whatsapp" :href="whatsapp" target="_blank" rel="noopener">Falar com a gente</a>
      </nav>
      <span>A Aportou não é corretora e não recomenda compra ou venda.</span>
    </div>
  </div>
</template>

<style scoped>
.asn__retomar { min-height: 44px; text-decoration: underline; color: var(--nu-ink); cursor: pointer; font: inherit; background: transparent; border: 0; }
.asn { background: var(--nu-page); color: var(--nu-ink); font-variant-numeric: tabular-nums; }

/* o céu cobalto com os dois brilhos; o cartão da oferta sobe 118px por cima dele */
.asn__ceu { position: relative; overflow: hidden; padding: clamp(40px, 5vw, 56px) 0 150px; background: var(--nu-grad-cobalto); color: var(--nu-white); }
.asn__brilho { position: absolute; border-radius: 50%; pointer-events: none; background: radial-gradient(closest-side, var(--nu-chat-luz-2), transparent); opacity: .85; animation: asn-brilho 9s var(--nu-ease-cor) infinite alternate; }
.asn__brilho--1 { right: -140px; top: -240px; width: 700px; height: 520px; }
.asn__brilho--2 { left: -200px; bottom: -260px; width: 600px; height: 440px; animation-delay: -3s; }
@keyframes asn-brilho { to { transform: translate(-24px, 16px) scale(1.06); } }
.asn__ceu-miolo { position: relative; width: min(1080px, calc(100% - 48px)); margin: 0 auto; }
.asn__titulo { margin: 0; max-width: 900px; font-size: clamp(40px, 5.6vw, 72px); font-weight: var(--nu-w-display); letter-spacing: -0.04em; line-height: 1.02; text-shadow: 0 18px 50px color-mix(in srgb, var(--nu-blue-deep) 50%, transparent); text-wrap: balance; animation: asn-entra 800ms var(--nu-ease-saida) backwards; }
.asn__so { white-space: nowrap; }
.asn__ponto { position: relative; display: inline-block; width: 14px; height: 14px; margin-left: 10px; vertical-align: .55em; border-radius: 50%; background: var(--nu-amber-soft); box-shadow: 0 0 0 3px color-mix(in srgb, var(--nu-amber-soft) 25%, transparent); }
.asn__dek { margin: 20px 0 0; max-width: 760px; color: var(--nu-blue-pale); font-size: clamp(18px, 2vw, 26px); font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-titulo); line-height: 1.3; animation: asn-entra 800ms var(--nu-ease-saida) 400ms backwards; }

/* o cartão da oferta: 720px no meio */
.asn__oferta {
  position: relative; z-index: 2; width: min(720px, calc(100% - 32px)); margin: -118px auto 0; box-sizing: border-box;
  display: flex; flex-direction: column; gap: 22px; padding: 36px 44px 30px;
  border-radius: 24px; background: var(--nu-white); box-shadow: var(--nu-shadow-float);
  animation: asn-entra 800ms var(--nu-ease-saida) 350ms backwards;
}
.asn__cancelado { margin: 0; padding: 12px 16px; border-radius: var(--nu-r-tile); background: var(--nu-green-bg); color: var(--nu-green-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.asn__preco { display: flex; align-items: baseline; gap: 16px; flex-wrap: wrap; }
.asn__grande { font-size: clamp(40px, 5vw, 56px); line-height: 1; font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); }
.asn__depois { color: var(--nu-gray); font-size: 19px; font-weight: var(--nu-w-texto); }
.asn__fio { height: 1px; background: var(--nu-line-2); }
.asn__vem { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.asn__vem li { font-size: 17px; line-height: 1.35; font-weight: var(--nu-w-texto); }
.asn__letra { margin: -4px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.4; text-align: center; }
.asn__erro { margin: -8px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45; text-align: center; }

/* embaixo: os bancos (500px) e as perguntas */
.asn__baixo { width: min(1080px, calc(100% - 48px)); margin: 56px auto 0; display: flex; gap: 48px; align-items: flex-start; }
.asn__bancos { width: 500px; flex: none; display: flex; flex-direction: column; gap: 18px; }
.asn__h2 { margin: 0; font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-display); letter-spacing: -0.03em; }
.asn__logos { list-style: none; margin: 0; padding: 20px 18px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border-radius: 20px; background: var(--nu-white); box-shadow: var(--nu-shadow-card); }
.asn__banco { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.asn__logo { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; overflow: hidden; background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-line-2); }
.asn__logo :deep(.cil) { border: 0; border-radius: 50% !important; }
.asn__logo--mais { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.asn__banco-nome { color: var(--nu-gray); font-size: 12.5px; font-weight: var(--nu-w-texto); white-space: nowrap; }
.asn__ajuda { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: var(--nu-w-texto); }
.asn__ajuda-icone { display: grid; place-items: center; width: 30px; height: 30px; flex: none; border-radius: 50%; background: var(--nu-green-bg); color: var(--nu-green-text); }
.asn__link { font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-color: var(--nu-line); text-underline-offset: 3px; color: inherit; }
.asn__link:hover { text-decoration-color: var(--nu-ink); }

.asn__perguntas { flex: 1; min-width: 0; }
.asn__perguntas .asn__h2 { margin-bottom: 18px; }
.asn__faq { border-radius: 20px; background: var(--nu-white); box-shadow: var(--nu-shadow-card); overflow: hidden; }
.asn__det + .asn__det { border-top: 1px solid var(--nu-line-2); }
.asn__sum { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; cursor: pointer; list-style: none; font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.asn__sum::-webkit-details-marker { display: none; }
.asn__sum:hover { background: var(--nu-row-hover); }
.asn__sum:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.asn__mais { flex: none; color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.asn__det[open] .asn__mais { transform: rotate(180deg); }
.asn__resp { margin: 0; padding: 0 22px 20px; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; }

.asn__pe { width: min(1080px, calc(100% - 48px)); margin: 40px auto 0; padding-bottom: 26px; display: flex; justify-content: space-between; gap: 16px 24px; flex-wrap: wrap; color: var(--nu-placeholder); font-size: 13px; font-weight: var(--nu-w-texto); }
.asn__nav { display: flex; gap: 20px; color: var(--nu-gray); }
.asn__nav a { color: inherit; }
.asn__nav a:hover { color: var(--nu-ink); }

@keyframes asn-entra { from { opacity: 0; transform: translateY(10px); } }

@media (max-width: 980px) {
  .asn__baixo { flex-direction: column; gap: 40px; }
  .asn__bancos { width: 100%; }
}
/* celular (S1Assinar_cel) */
@media (max-width: 640px) {
  .asn__ceu { padding: 32px 0 120px; }
  .asn__brilho--2 { display: none; }
  .asn__ceu-miolo { width: auto; padding: 0 20px; }
  .asn__ponto { width: 10px; height: 10px; margin-left: 6px; }
  .asn__dek { margin-top: 14px; }
  .asn__oferta { width: auto; margin: -92px 16px 0; padding: 26px 20px 22px; gap: 18px; }
  .asn__depois { font-size: var(--nu-fs-md); }
  .asn__vem li { font-size: var(--nu-fs-md); }
  .asn__baixo { width: auto; margin: 40px 20px 0; }
  .asn__logos { grid-template-columns: repeat(4, minmax(0, 1fr)); row-gap: 14px; padding: 18px 12px; }
  .asn__pe { width: auto; margin: 32px 20px 0; flex-direction: column; }
}
@media (prefers-reduced-motion: reduce) {
  .asn__brilho, .asn__titulo, .asn__dek, .asn__oferta { animation: none; }
  .asn__mais { transition: none; }
}
</style>
