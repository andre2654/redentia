<script setup lang="ts">
// O chat da Aportou como painel (02/11/2026, pedido do dono: "o chat agora não
// será uma janela e sim um componente que pode ser aberto em qualquer
// página"). Montado no layout padrão; abre pela caixa de conversa da página
// (NuConversa), por useChatPainel().abrir(pergunta) de qualquer tela e pelos
// deep-links `?pergunta=` (abre com a pergunta) e `?chat=1` (só abre).
//
// Fora do Início e da Carteira (08/12/2026) o painel nasce do lançador do canto
// (ChatCanto): a pílula cresce até ele e o conteúdo entra depois da forma; as
// sugestões do vazio, o chip do campo, o contexto anexado e a pergunta
// pré-escrita vêm do que a página registrou (useChatDaPagina).
//
// A conversa nova (X1ChatPainel, 07/12/2026): é UMA conversa em dois tamanhos.
// O painel fica solto da borda, por cima da página, sem tirar a pessoa de onde
// está (a página não encolhe mais). Em cima, a marca, o título da conversa,
// "Abrir em tela cheia" (a /conversa, a casa da conversa) e fechar; no meio,
// o fio (ChatFio) sobre o fundo de rabiscos (ChatFundo); embaixo, o campo com a
// roupa da caixa de conversa nova (ChatComposer). No celular é uma folha de
// tela cheia. Esc fecha (o histórico antes, se aberto). Não prende o Tab: é
// um painel ao lado, não um modal.
//
// Na /conversa o painel não aparece (a página é a conversa), mas segue sendo
// quem manda a pergunta: a NuConversa da página chama perguntar() e o painel
// consome a pendente, com os mesmos portões.
//
// A conversa é a do useNuChat (stream, sessões, gate da assinatura). Quem não
// entrou vai à folha de conta e volta para a mesma página com a pergunta em
// ?pergunta= (utils/chat-painel.ts): ela é enviada sozinha na volta, porque
// quem mandou ao login deixou o marcador na aba. Um ?pergunta= de fora só
// preenche o campo e espera a pessoa enviar (acaoDoPedido).
import { acaoDoPedido, esquecerPerguntaDoGate, lerPerguntaDoGate, MAX_CONTEXTOS, pedidoDaQuery, podeRetomarPerguntaAqui, querySemPedido, sugestoesDaRota, tickerDaRota } from '~/utils/chat-painel'
import { CHAVE_POS_LOGIN, type ContextoDoChat } from '~/composables/useChatPainel'
import type { NuChatMsg } from '~/composables/useNuChat'
import { tituloDaConversa } from '~/utils/conversa'
import { mensagemParaOWhatsapp, siglaDaInstituicao } from '~/utils/moldura'
import { linkDoWhatsapp } from '~/utils/converse'

const route = useRoute()
const router = useRouter()
const painel = useChatPainel()
const chat = useNuChat()
const { isAuthenticated } = useAuthState()
const assinatura = useAssinatura()
const { perfil } = useMoldura()

const { aberto, contextos } = painel
const { messages, streaming, sessionId, sessions, sessionsLoading, loadingSessionId } = chat

const texto = ref('')
const historico = ref(false)
const novoId = ref<string | null>(null)
const corpo = ref<HTMLElement | null>(null)
const composer = ref<{ focar: () => void } | null>(null)
const apontador = ref(false)
const pediuAnexo = ref(false)
let focoAntes: HTMLElement | null = null

/** a /conversa é a conversa em tela cheia: lá o painel não se desenha */
const naTelaCheia = computed(() => route.path.replace(/\/+$/, '') === '/conversa')
const visivel = computed(() => aberto.value && !naTelaCheia.value)

/* o que a página oferece à conversa (useChatDaPagina): as perguntas prontas do
   vazio e o chip do campo. Sem registro, as da rota. */
const daPagina = computed(() => chatDaPaginaAtual())
const sugestoes = computed(() => {
  const s = sugestoesDaPagina(daPagina.value)
  return s.length ? s : sugestoesDaRota(route.path).slice(0, 3)
})
/* fora do Início e da Carteira o painel nasce do lançador do canto (ChatCanto) ou
   da janelinha do ativo: a forma cresce até o tamanho do painel e o conteúdo
   entra depois dela (só opacidade). Sem isso, a entrada de sempre (desliza). */
const cantoAtivo = useState<boolean>('nu:chat-canto:ativo', () => false)
const entrada = computed(() => (cantoAtivo.value || painel.origem.value ? 'cpn-morfo' : 'cpn'))
const vazio = computed(() => messages.value.length === 0 && !streaming.value && !loadingSessionId.value)
const loginHref = computed(() => `/login?redirect=${encodeURIComponent(route.fullPath)}`)
const dica = computed(() => (contextos.value.length >= MAX_CONTEXTOS
  ? `Até ${MAX_CONTEXTOS} pedaços da página por pergunta.`
  : 'Clique em algo da página para mostrar à Aportou.'))

/** o título do cabeçalho: o da conversa aberta, senão a primeira pergunta */
const titulo = computed(() => tituloDaConversa(sessions.value.find((s) => s.id === sessionId.value)?.title, messages.value))

/* ——— o que a Aportou lê junto (o chip do campo) ———
   O ticker é o da rota (o mesmo que vai no routeContext do envio): "Falando
   sobre PETR4". Sem ativo na página, quem assina pergunta da carteira (as
   bolinhas dos bancos, como na NuConversa) e os outros, do mercado. */
const tickerDaPagina = computed(() => tickerDaRota(route.path))
const { connections, ensure } = useContasConectadas()
watch(() => perfil.value === 'assinante' && aberto.value, (a) => { if (a) ensure() }, { immediate: true })
const contextoDoCampo = computed(() => {
  const t = tickerDaPagina.value
  if (t) return { rotulo: t, ticker: t }
  const c = daPagina.value.contexto
  if (c) return { rotulo: c.rotulo, ticker: c.ticker, icone: c.icone }
  if (perfil.value === 'assinante') return { rotulo: 'Minha carteira', bancos: connections.value.slice(0, 3).map((c) => siglaDaInstituicao(c.institution_name)), icone: 'carteira' as const }
  return { rotulo: 'Mercado', icone: 'mercado' as const }
})
const convite = computed(() => (messages.value.length ? 'Responda ou pergunte' : tickerDaPagina.value ? `Pergunte sobre ${tickerDaPagina.value}` : 'Pergunte à Aportou'))
const zap = computed(() => linkDoWhatsapp(undefined, mensagemParaOWhatsapp(texto.value)))
/** a folha de tela cheia do celular não tem canto */
const folha = ref(false)

/* ——— enviar ———
   Quem não entrou vê a folha de cadastro com a pergunta (o herói da pergunta
   guardada); com a conta aberta, o painel reabre e manda. Quem entrou e não
   assina vê o quiz da assinatura de cara (dono, 02/11/2026: "se estiver
   logado mas não for assinante, já mostra o quiz logo de cara"). */
const quiz = useQuizAssinatura()

// o gate da conversa (o envio barrado, ou o chat-service com
// assinatura_necessaria) abre o quiz no lugar da folha antiga
watch(() => assinatura.gate.value, (g) => {
  if (g !== 'chat') return
  assinatura.fecharGate()
  quiz.abrir('chat')
})

/** Devolve se a pergunta saiu agora (false: barrada no gate, à espera da conta ou com outra resposta chegando). */
async function enviar(pergunta: string, junto: ContextoDoChat[]): Promise<boolean> {
  const q = pergunta.trim()
  if (!q || streaming.value) return false
  if (!isAuthenticated.value) { painel.pedirConta(q, junto); return false }
  historico.value = false
  const ok = await chat.send(q, { contextos: junto, rota: route.path })
  // não saiu (gate da assinatura): a pergunta e os chips voltam ao campo
  if (!ok) {
    if (!texto.value) texto.value = q
    for (const c of junto) painel.anexar(c)
  }
  return ok
}

function enviarDoCampo() {
  const q = texto.value.trim()
  if (!q) return
  const junto = [...contextos.value]
  texto.value = ''
  contextos.value = []
  void enviar(q, junto)
}

function onFollowup(t: string) {
  if (streaming.value) return
  const junto = [...contextos.value]
  contextos.value = []
  void enviar(t, junto)
}

/* os botões e a lista da resposta (o motor novo): tocar manda o texto como
   mensagem da pessoa, pelo mesmo caminho do campo, e marca o escolhido (o que
   desliga o conjunto). Se a pergunta não saiu, o conjunto volta a aceitar toque. */
async function onEscolha(m: NuChatMsg, t: string) {
  if (streaming.value || m.escolha) return
  m.escolha = t
  const junto = [...contextos.value]
  contextos.value = []
  if (!(await enviar(t, junto))) m.escolha = undefined
}

/* o "Tentar de novo" de uma resposta que falhou: a conversa antiga que não
   abriu abre de novo; a pergunta que não teve resposta sai de novo, no lugar */
function onTentar(m: NuChatMsg) {
  if (streaming.value) return
  if (m.sessaoQueFalhou) { void abrirSessao(m.sessaoQueFalhou); return }
  const q = chat.retirarFalha(m.id)
  if (q) void enviar(q, [])
}

// a pergunta que chegou pela caixa da página (ou por abrir(q) de qualquer
// tela). Na /conversa o painel fica fechado e a pergunta sai do mesmo jeito.
watch([aberto, () => painel.pendente.value, naTelaCheia], ([a, p, cheia]) => {
  if (!import.meta.client || !(a || cheia) || !p) return
  const pend = painel.consumirPendente()
  if (pend) void enviar(pend.texto, pend.contextos)
}, { immediate: true })

// o texto que alguém pediu para pôr no campo sem enviar (preencher): a
// pessoa lê e manda ela mesma
watch([aberto, () => painel.rascunho.value], ([a, r]) => {
  if (!import.meta.client || !a || !r) return
  painel.rascunho.value = null
  // a pergunta pré-escrita da página (soSeVazio) não passa por cima do que a pessoa escreveu
  if (r.soSeVazio && texto.value.trim()) return
  texto.value = r.texto
  nextTick(() => composer.value?.focar())
}, { immediate: true })

// a pergunta que esbarrou na assinatura (o quiz abriu no lugar): quando a pessoa
// volta assinante, o painel abre e a manda sozinho. Fora do meio do fluxo
// (login, /assinar) e só com a assinatura confirmada: com o webhook atrasado,
// espera o snapshot virar e tenta de novo.
let retomando = false
function retomarPerguntaDoGate() {
  if (!import.meta.client || retomando || !isAuthenticated.value) return
  if (!podeRetomarPerguntaAqui(route.path)) return
  const p = lerPerguntaDoGate(localStorage, Date.now())
  if (!p) return
  if (!assinatura.carregado.value) { void assinatura.carregar(); return }
  if (!assinatura.assinante.value || assinatura.situacao.value === 'desconhecido') return
  retomando = true
  esquecerPerguntaDoGate(localStorage)
  painel.abrir(p.texto, p.contextos)
  retomando = false
}
onMounted(retomarPerguntaDoGate)
watch([() => assinatura.carregado.value, () => assinatura.assinante.value, () => route.path], retomarPerguntaDoGate)

/* ——— histórico ——— */
// pediram o painel já na lista de conversas
watch([aberto, () => painel.conversasPedidas.value], ([a, pedidas]) => {
  if (!import.meta.client || !a || !pedidas) return
  painel.conversasPedidas.value = false
  historico.value = true
  if (isAuthenticated.value) void chat.loadSessions()
}, { immediate: true })

function alternarHistorico() {
  historico.value = !historico.value
  if (historico.value && isAuthenticated.value) void chat.loadSessions()
}
async function abrirSessao(id: string) {
  historico.value = false
  await chat.openSession(id)
  rolarAoFim(false)
}

/* ——— "Abrir em tela cheia": a mesma conversa na /conversa ——— */
function telaCheia() {
  // a conversa já é a mesma (o useNuChat é um só); a sessão vai na URL para a tela cheia reabrir num recarregar
  const q = sessionId.value ? { sessao: sessionId.value } : undefined
  painel.fechar()
  void navigateTo({ path: '/conversa', query: q })
}

/* ——— rolagem: segue a resposta enquanto a pessoa está no fim ——— */
const ultima = computed(() => messages.value[messages.value.length - 1])
function rolarAoFim(suave = true) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = corpo.value
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: suave ? 'smooth' : 'auto' })
  }))
}
function pertoDoFim(): boolean {
  const el = corpo.value
  return !el || el.scrollTop + el.clientHeight >= el.scrollHeight - 160
}
watch(() => messages.value.length, () => rolarAoFim(true))
watch(() => (ultima.value?.content.length ?? 0) + (ultima.value?.pecas?.length ?? 0), () => { if (pertoDoFim()) rolarAoFim(false) })

// o teclado do celular: a folha fica na área visível e o fio acompanha o fim
useChatTeclado(() => { if (visivel.value && pertoDoFim()) rolarAoFim(false) })

/* ——— o chip que acabou de entrar ganha o "pop" ——— */
watch(() => contextos.value.length, (n, antes) => {
  if (n > (antes ?? 0)) {
    novoId.value = contextos.value[n - 1]?.id ?? null
    pediuAnexo.value = false
    setTimeout(() => { novoId.value = null }, 600)
  }
})

/* ——— abrir / fechar ——— */
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !visivel.value) return
  // outro modal por cima (a folha da assinatura, o cadastro) fecha primeiro
  if (assinatura.gate.value || document.querySelector('[aria-modal="true"]:not(.cpn)')) return
  if (historico.value) { historico.value = false; return }
  painel.fechar()
}

function celular() { return window.matchMedia('(max-width: 759px)').matches }
let mqFolha: MediaQueryList | null = null
function lerFolha() { folha.value = !!mqFolha?.matches }

watch(visivel, async (a) => {
  if (!import.meta.client) return
  const html = document.documentElement
  html.classList.toggle('nu-chat-aberto', a)
  if (a) {
    focoAntes = document.activeElement as HTMLElement | null
    if (celular()) html.style.overflow = 'hidden'
    if (isAuthenticated.value && !sessions.value.length) void chat.loadSessions()
    await nextTick()
    // no celular o foco subiria o teclado por cima da resposta que vai chegar
    if (!celular()) composer.value?.focar()
    if (messages.value.length) rolarAoFim(false)
  } else {
    html.style.removeProperty('overflow')
    historico.value = false
    pediuAnexo.value = false
    // o foco volta para onde estava
    if (focoAntes && document.contains(focoAntes)) focoAntes.focus({ preventScroll: true })
    focoAntes = null
  }
})

/* ——— deep-links ?pergunta= e ?chat=1 ——— */
function lerPedido() {
  const pedido = pedidoDaQuery(route.path, route.query as Record<string, unknown>)
  if (!pedido.abrir) return
  let aba: Storage | null = null
  try { aba = sessionStorage } catch { /* sem storage: nunca envia sozinho */ }
  // enviar: a volta do login que esta aba pediu. Preencher: qualquer outro
  // link (de fora, ou do visitante, que ao enviar vai ao login)
  const acao = acaoDoPedido(pedido, isAuthenticated.value, aba, Date.now())
  if (acao.tipo === 'enviar') painel.abrir(acao.pergunta)
  else if (acao.tipo === 'preencher') { texto.value = acao.pergunta; painel.abrir() }
  else painel.abrir()
  void router.replace({ query: querySemPedido(route.query as Record<string, unknown>) as Record<string, string> })
}
watch(() => route.query, lerPedido)

onMounted(() => {
  apontador.value = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  mqFolha = window.matchMedia('(max-width: 759px)')
  lerFolha()
  mqFolha.addEventListener('change', lerFolha)
  window.addEventListener('keydown', onKey)
  lerPedido()
  // pergunta longa demais para o redirect do login volta pelo sessionStorage
  if (isAuthenticated.value) {
    let guardada: string | null = null
    try { guardada = sessionStorage.getItem(CHAVE_POS_LOGIN); sessionStorage.removeItem(CHAVE_POS_LOGIN) } catch { /* sem storage */ }
    if (guardada) painel.abrir(guardada)
  }
  if (visivel.value) document.documentElement.classList.add('nu-chat-aberto')
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  mqFolha?.removeEventListener('change', lerFolha)
  document.documentElement.classList.remove('nu-chat-aberto')
  document.documentElement.style.removeProperty('overflow')
})
</script>

<template>
  <Transition :name="entrada">
    <aside
      v-if="visivel" class="cpn" :class="{ 'cpn--atras': !!assinatura.gate.value, 'cpn--folha': folha }"
      aria-label="Conversa com a Aportou"
    >
      <header class="cpn__topo">
        <span class="cpn__marca" aria-hidden="true"><MarcaCorte :largura="15" cor="var(--nu-blue-on-dark)" /></span>
        <h2 class="cpn__titulo" :title="titulo">{{ titulo }}</h2>
        <a href="/conversa" class="cpn__cheia" title="A mesma conversa, na tela cheia" @click.prevent="telaCheia">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
          <span class="cpn__cheia-txt">Abrir em tela cheia</span>
        </a>
        <button type="button" class="cpn__icone" aria-label="Fechar a conversa" title="Fechar (Esc)" @click="painel.fechar()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </header>

      <div class="cpn__palco">
        <ChatFundo />
        <div ref="corpo" class="cpn__corpo">
          <ChatHistorico
            v-if="historico"
            :sessions="sessions" :carregando="sessionsLoading" :ativa-id="sessionId"
            @abrir="abrirSessao" @apagar="chat.deleteSession"
          />

          <div v-else-if="vazio" class="cpn__vazio">
            <h3 class="cpn__vazio-titulo">Pergunte qualquer coisa.</h3>
            <p class="cpn__vazio-sub">Sobre um ativo, a sua carteira ou o mercado de hoje.</p>
            <div class="cpn__sugs">
              <button v-for="(s, k) in sugestoes" :key="s" type="button" class="cpn__sug" :style="{ '--k': k }" @click="onFollowup(s)">{{ s }}</button>
            </div>
            <!-- o cabeçalho do quadro só tem tela cheia e fechar: as conversas de antes moram aqui, no vazio (e na lateral e na tela cheia) -->
            <button v-if="isAuthenticated" type="button" class="cpn__antigas" @click="alternarHistorico">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" /><path d="M3.5 4.5V9H8" /><path d="M12 7.5V12l3 2" /></svg>
              Conversas anteriores
            </button>
          </div>

          <ChatFio v-else :login-href="loginHref" @followup="onFollowup" @escolher="onEscolha" @tentar="onTentar" />
        </div>

        <footer class="cpn__pe">
          <p v-if="apontador && (pediuAnexo || contextos.length)" class="cpn__dica">
            <span class="cpn__dica-ponto" aria-hidden="true" />{{ dica }}
          </p>
          <ChatComposer
            ref="composer" v-model="texto" :contextos="contextos" :streaming="streaming" :novo-id="novoId" :convite="convite"
            :contexto="contextoDoCampo" :whatsapp="zap"
            @enviar="enviarDoCampo" @parar="chat.stop()" @remover="painel.remover" @anexar="pediuAnexo = true"
          />
          <p class="cpn__aviso">Resposta gerada por IA. Não é recomendação de compra ou venda.</p>
        </footer>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.cpn {
  /* solto da borda, por cima da página (X1ChatPainel): a página não encolhe */
  position: fixed; z-index: 51; top: var(--chat-painel-margem); right: var(--chat-painel-margem); bottom: var(--chat-painel-margem);
  width: var(--chat-painel-w, 440px);
  display: flex; flex-direction: column; overflow: hidden; background: var(--nu-page);
  /* 26: o raio da forma que cresce do lançador (ChatCanto, R = 26); mudar um pede mudar o outro */
  border-radius: 26px;
  box-shadow: var(--nu-cartao-sombra-folha);
}
.cpn--atras { z-index: 40; }

/* o topo: a marca, o título da conversa, "Abrir em tela cheia" e fechar */
.cpn__topo {
  flex: none; height: 60px; padding: 0 10px 0 18px; display: flex; align-items: center; gap: 6px;
  background: var(--nu-page); border-bottom: 1px solid var(--nu-band);
}
.cpn__marca { width: 28px; height: 28px; flex: none; margin-right: 4px; border-radius: 50%; background: var(--nu-ink); display: grid; place-items: center; }
.cpn__titulo {
  flex: 1; min-width: 0; margin: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: 0; line-height: 1.3;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cpn__cheia {
  flex: none; height: 34px; padding: 0 12px 0 10px; border-radius: var(--nu-r-pill); border: 1px solid var(--nu-line); background: var(--nu-white);
  display: flex; align-items: center; gap: 6px; color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap; text-decoration: none;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cpn__cheia:hover { background: var(--nu-band); border-color: var(--nu-gray); color: var(--nu-ink); }
.cpn__icone {
  width: 36px; height: 36px; flex: none; border: 0; border-radius: 50%; padding: 0; display: grid; place-items: center; cursor: pointer;
  background: transparent; color: var(--nu-gray);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cpn__icone:hover { background: var(--nu-band); color: var(--nu-ink); }
.cpn__icone:active { transform: scale(.94); }
.cpn__icone--on { background: var(--nu-band); color: var(--nu-ink); }
:is(.cpn__icone, .cpn__cheia):focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 0; }

/* o meio: o fundo de rabiscos parado atrás, o fio rolando por cima */
.cpn__palco { position: relative; isolation: isolate; flex: 1; min-height: 0; display: flex; flex-direction: column; }
.cpn__corpo { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 16px 18px 12px; }

/* vazio: o convite e as sugestões da página, em cascata de 60ms, sobre base lisa */
.cpn__vazio { padding: clamp(24px, 6vh, 64px) 0 12px; }
.cpn__vazio-titulo {
  width: fit-content; margin: 0; padding: 2px 8px; border-radius: var(--nu-r-tag); background: var(--nu-page);
  color: var(--nu-ink); font-size: clamp(26px, 3.2vh, 30px); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.1;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
.cpn__vazio-sub {
  width: fit-content; margin: 8px 0 0; padding: 2px 8px; border-radius: var(--nu-r-tag); background: var(--nu-page);
  color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) 60ms both;
}
.cpn__sugs { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 20px; }
.cpn__sug {
  min-height: 44px; max-width: 100%; text-align: left; padding: 8px 18px; border: 0; border-radius: var(--nu-r-pill);
  background: var(--nu-white); box-shadow: inset 0 0 0 1.5px var(--nu-blue); cursor: pointer;
  color: var(--nu-blue-text); font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.3;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(120ms + var(--k) * var(--nu-passo-cascata));
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cpn__sug:hover { background: var(--nu-blue); color: var(--nu-white); }
.cpn__sug:active { transform: scale(.98); }
.cpn__sug:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.cpn__antigas {
  display: inline-flex; align-items: center; gap: 8px; margin-top: 20px; height: 36px; padding: 0 14px 0 12px; border: 1px solid var(--nu-line); border-radius: var(--nu-r-pill);
  background: var(--nu-page); color: var(--nu-ink); font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cpn__antigas:hover { background: var(--nu-white); }
.cpn__antigas:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

/* o pé: o campo sobre o creme que sobe dos rabiscos */
.cpn__pe { flex-shrink: 0; padding: 14px 14px calc(10px + env(safe-area-inset-bottom)); background: linear-gradient(180deg, transparent 0%, var(--nu-page) 35%); }
.cpn__dica {
  display: flex; align-items: center; gap: 8px; width: fit-content; margin: 0 8px 10px; padding: 3px 10px; border-radius: var(--nu-r-pill); background: var(--nu-page);
  color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.4;
}
.cpn__dica-ponto { flex-shrink: 0; width: 9px; height: 9px; border-radius: 50%; background: var(--nu-anel); }
.cpn__aviso { margin: 10px 8px 0; color: var(--nu-gray); font-size: 12.5px; font-weight: var(--nu-w-texto); line-height: 1.4; text-align: center; }

/* o painel entra de leve (o t4-in do quadro) e sai pelo mesmo caminho, mais rápido */
.cpn-enter-active { transition: transform var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-media) var(--nu-ease-cor); }
.cpn-leave-active { transition: transform var(--nu-dur-media) var(--nu-ease-cor), opacity var(--nu-dur-media) var(--nu-ease-cor); }
.cpn-enter-from, .cpn-leave-to { transform: translateX(24px); opacity: 0; }

/* nascendo do lançador (ChatCanto): a forma faz o caminho; o conteúdo só aparece
   quando ela está chegando (180ms, ChatCanto ENTRA) e some antes de ela voltar.
   Só opacidade. */
.cpn-morfo-enter-active { transition: opacity 170ms var(--nu-ease-cor) 180ms; }
.cpn-morfo-leave-active { transition: opacity 110ms var(--nu-ease-cor); }
.cpn-morfo-enter-from, .cpn-morfo-leave-to { opacity: 0; }

@media (max-width: 759px) {
  /* a folha de tela cheia, na área visível: com o teclado aberto, a caixa fica logo acima dele (useChatTeclado) */
  .cpn { inset: auto 0; top: var(--chat-vv-topo, 0px); height: var(--chat-vv-alto, 100dvh); width: 100%; border-radius: 0; box-shadow: none; }
  .cpn__topo { height: calc(56px + env(safe-area-inset-top)); padding-top: env(safe-area-inset-top); padding-left: 14px; }
  .cpn__cheia { width: 36px; padding: 0; justify-content: center; }
  .cpn__cheia-txt { display: none; }
  .cpn__corpo { padding: 12px 14px 12px; }
  .cpn__pe { padding-left: 12px; padding-right: 12px; }
  /* no celular a folha de tela cheia sobe do pé */
  .cpn-enter-from, .cpn-leave-to { transform: translateY(40px); }
}
@media (prefers-reduced-motion: reduce) {
  .cpn-enter-active, .cpn-leave-active, .cpn-morfo-enter-active, .cpn-morfo-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor); }
  .cpn-enter-from, .cpn-leave-to { transform: none; }
}
</style>

<style>
/* O painel fica por cima da página (X1ChatPainel, 07/12/2026): a página não
   encolhe mais ao lado dele. */
:root { --chat-painel-w: 440px; --chat-painel-margem: 12px; }
</style>
