<script setup lang="ts">
// A Conversa em tela cheia (X1ChatVazio, X1Chat e X1Chat_cel, 07/12/2026): a
// casa da conversa, com o histórico e a leitura longa. É a MESMA conversa do
// painel (o useNuChat é um só): "Abrir em tela cheia" traz para cá o que
// estava no painel, e as Conversas da lateral abrem aqui direto.
//
// Dois estados:
// - antes de perguntar: o azul com "Oi, André. O que você quer saber?", a caixa
//   de conversa encaixada, as perguntas com número de verdade ("Na sua
//   carteira", do mesmo resumo do Início; "No pregão de sexta", da bolsa do
//   dia) e "Continue de onde parou" (as conversas do GET /sessions);
// - em andamento: a tela de mensagens presa à janela (cabeçalho, o fio sobre o
//   fundo de rabiscos, a caixa embaixo), sem rodapé, como app de mensagens.
//
// Quem manda a pergunta é o ChatPainel (montado no layout, fechado aqui): a
// NuConversa chama perguntar() com os portões de sempre. Sem conta: a folha de
// conta com a pergunta guardada. Conta sem assinatura: o quiz. O visitante NÃO
// recebe resposta grátis (o limite da conversa grátis é decisão em aberto do
// dono): para ele, só o estado vazio e o convite. Nada de venda para quem assina.
//
// PRIVACIDADE e hidratação: o nome, a carteira e as conversas só chegam no
// cliente, depois de montar (a borda cacheia as páginas). O servidor desenha o
// vazio com a pergunta da bolsa; o perfil sai igual nos dois lados (useMoldura).
import type { NuChatMsg } from '~/composables/useNuChat'
import { diaDaConversa, diaDoPregao, perguntasDaCarteira, perguntasDoPregao, quandoNoCabecalho, seloDaConversa, tituloDaConversa, type PerguntaDoVazio } from '~/utils/conversa'

const props = withDefaults(defineProps<{
  /** a galeria do dev: a conversa é de exemplo (o rodapé diz) */
  exemplo?: boolean
}>(), { exemplo: false })

const route = useRoute()
const router = useRouter()
const painel = useChatPainel()
const chat = useNuChat()
const { perfil } = useMoldura()
const { isAuthenticated, firstName } = useAuthState()
const topo = useCarteiraNoTopo()
const { messages, streaming, sessionId, sessions, sessionsLoading, loadingSessionId } = chat

const montada = ref(false)
const nome = ref('')
const historico = ref(false)
const rolo = ref<HTMLElement | null>(null)
/** quando a conversa começou: a da sessão, ou o primeiro envio desta visita */
const inicio = useState<string | null>('conversa:inicio', () => null)

const assina = computed(() => perfil.value === 'assinante')
const visitante = computed(() => perfil.value === 'visitante')
const vazio = computed(() => !messages.value.length && !loadingSessionId.value && !streaming.value)
const emTela = computed(() => !vazio.value || historico.value)

/* ——— antes de perguntar ——— */
const saudacao = computed(() => {
  if (visitante.value) return 'Pergunte sobre o mercado.'
  return nome.value ? `Oi, ${nome.value}. O que você quer saber?` : 'O que você quer saber?'
})
const apoio = computed(() => (assina.value
  ? 'A Aportou lê a sua carteira e o pregão antes de responder.'
  : 'A Aportou lê o pregão e os dados da B3 antes de responder.'))
const placeholder = computed(() => (assina.value ? 'Pergunte sobre o seu dinheiro' : 'Pergunte sobre o mercado'))

const daCarteira = computed<PerguntaDoVazio[]>(() => (assina.value ? perguntasDaCarteira(topo.carteira.value?.dia) : []))
const carteiraCarregando = computed(() => assina.value && (topo.estado.value === 'parado' || topo.estado.value === 'carregando'))
const recentes = computed(() => sessions.value.slice(0, 3))

function perguntar(q: string) { painel.perguntar(q) }
// o convite do visitante abre a folha de conta (como as ferramentas), não o
// quiz: o quiz é do topo e da preço teto. Com a conta, ele volta para cá.
const folha = useCadastroFolha()
function criarConta() { folha.abrir({ gesto: 'geral' }, () => true, '/conversa') }

/* ——— em andamento ——— */
const sessaoAtual = computed(() => sessions.value.find((s) => s.id === sessionId.value) ?? null)
const titulo = computed(() => (historico.value && vazio.value ? 'Conversas' : tituloDaConversa(sessaoAtual.value?.title, messages.value)))
const quando = computed(() => sessaoAtual.value?.createdAt ?? inicio.value)
const selo = computed(() => (montada.value ? seloDaConversa(quando.value) : ''))
const sobre = computed(() => {
  const base = assina.value ? 'Sobre Minha carteira' : 'Sobre o mercado'
  const q = montada.value ? quandoNoCabecalho(quando.value) : ''
  return q ? `${base} · ${q}` : base
})
const loginHref = computed(() => `/login?redirect=${encodeURIComponent(route.fullPath)}`)

watch(() => messages.value.length, (n, antes) => {
  if (n > 0 && !antes && !sessionId.value) inicio.value = new Date().toISOString()
  if (!n) inicio.value = null
})

function onFollowup(t: string) { if (!streaming.value) painel.perguntar(t) }
async function onEscolha(m: NuChatMsg, t: string) {
  if (streaming.value || m.escolha) return
  m.escolha = t
  painel.perguntar(t)
}
/* o "Tentar de novo": a conversa antiga reabre; a pergunta sem resposta sai de novo */
function onTentar(m: NuChatMsg) {
  if (streaming.value) return
  if (m.sessaoQueFalhou) { void abrirSessao(m.sessaoQueFalhou); return }
  const q = chat.retirarFalha(m.id)
  if (q) painel.perguntar(q)
}
function novaConversa() {
  chat.newConversation()
  historico.value = false
}
function alternarHistorico() {
  historico.value = !historico.value
  if (historico.value && isAuthenticated.value) void chat.loadSessions()
}
async function abrirSessao(id: string) {
  historico.value = false
  await chat.openSession(id)
  rolarAoFim(false)
}
function voltar() {
  if (historico.value) { historico.value = false; return }
  if (window.history.length > 1) router.back()
  else void navigateTo('/')
}

/* ——— rolagem: segue a resposta enquanto a pessoa está no fim ——— */
function rolarAoFim(suave = true) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = rolo.value
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: suave ? 'smooth' : 'auto' })
  }))
}
function pertoDoFim(): boolean {
  const el = rolo.value
  return !el || el.scrollTop + el.clientHeight >= el.scrollHeight - 200
}
const ultima = computed(() => messages.value[messages.value.length - 1])
watch(() => messages.value.length, () => rolarAoFim(true))
watch(() => (ultima.value?.content.length ?? 0) + (ultima.value?.pecas?.length ?? 0), () => { if (pertoDoFim()) rolarAoFim(false) })

// o teclado do celular: o quadro fica na área visível e o fio acompanha o fim
useChatTeclado(() => { if (emTela.value && pertoDoFim()) rolarAoFim(false) })

// aqui a conversa é a página: o painel não abre por cima dela (o "+" da caixa
// e as Conversas da lateral pedem o painel; a conversa aparece aqui mesmo)
watch(() => painel.aberto.value, (a) => { if (a) painel.fechar() })

// a tela em andamento é presa à janela: a página por baixo não rola
watch(emTela, (t) => { if (import.meta.client) document.documentElement.classList.toggle('nu-conversa-cheia', t) })

// ?sessao=: a conversa que o painel ou um link pediu; a URL acompanha a conversa aberta
watch(sessionId, (id) => {
  if (!import.meta.client || props.exemplo) return
  const atual = typeof route.query.sessao === 'string' ? route.query.sessao : null
  if ((id ?? null) !== atual) void router.replace({ query: { ...route.query, sessao: id ?? undefined } })
})

onMounted(() => {
  montada.value = true
  nome.value = firstName.value ?? ''
  document.documentElement.classList.toggle('nu-conversa-cheia', emTela.value)
  if (painel.aberto.value) painel.fechar()
  if (isAuthenticated.value) {
    void topo.carregar()
    if (!sessions.value.length) void chat.loadSessions()
    const pedida = typeof route.query.sessao === 'string' ? route.query.sessao : null
    if (pedida && pedida !== sessionId.value && !props.exemplo) void abrirSessao(pedida)
  }
  if (messages.value.length) rolarAoFim(false)
})
onBeforeUnmount(() => { document.documentElement.classList.remove('nu-conversa-cheia') })

/* ——— a bolsa do dia (SSR: a pergunta do pregão sai no HTML) ——— */
const { bolsa } = await useBolsaDoDia()
const doPregao = computed(() => perguntasDoPregao(bolsa.value))
const diaDaBolsa = computed(() => diaDoPregao(bolsa.value?.ibov?.data))
const dataDaBolsa = computed(() => {
  const d = bolsa.value?.ibov?.data
  return d && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''
})
const nota = computed(() => {
  const partes: string[] = []
  if (dataDaBolsa.value) partes.push(`Preços do pregão de ${diaDaBolsa.value}, ${dataDaBolsa.value}.`)
  if (props.exemplo) partes.push('Conversa de exemplo.')
  partes.push('A Aportou não recomenda compra ou venda.')
  return partes.join(' ')
})
</script>

<template>
  <div class="cte" :class="{ 'cte--tela': emTela }">
    <!-- ——— antes de perguntar (X1ChatVazio) ——— -->
    <template v-if="!emTela">
      <NuAzul rotulo="Conversa com a Aportou">
        <div class="cte__saudacao">
          <h1 class="cte__h1 nu-t4-num">{{ saudacao }}</h1>
          <p class="cte__apoio nu-t4-in" style="animation-delay: .2s">{{ apoio }}</p>
        </div>
      </NuAzul>
      <div class="cte__baixo">
        <ChatFundo />
        <div class="cte__coluna">
          <NuConversa encaixada :placeholder="placeholder" :sugestoes="false" />

          <div v-if="daCarteira.length || carteiraCarregando || doPregao.length" class="cte__cartoes">
            <section v-if="assina && (daCarteira.length || carteiraCarregando)" class="cte__cartao" aria-labelledby="cte-carteira">
              <h2 id="cte-carteira" class="cte__cartao-titulo">Na sua carteira</h2>
              <div v-if="carteiraCarregando" class="cte__esq" aria-hidden="true">
                <div v-for="k in 3" :key="k" class="cte__esq-linha">
                  <NuSkeleton variant="line" width="36px" height="36px" radius="11px" />
                  <div class="cte__esq-txt"><NuSkeleton variant="line" height="13px" :width="k === 2 ? '64%' : '78%'" radius="pill" /><NuSkeleton variant="line" height="10px" width="44%" radius="pill" /></div>
                </div>
              </div>
<template v-else>
              <button v-for="p in daCarteira" :key="p.texto" type="button" class="cte__pergunta" @click="perguntar(p.texto)">
                <ChatLogoDoAtivo v-if="p.ticker" :ticker="p.ticker" :tamanho="36" :raio="11" />
                <span v-else class="cte__ico" aria-hidden="true"><MolduraIcone :nome="p.icone ?? 'carteira'" :tamanho="18" /></span>
                <span class="cte__pergunta-txt"><span class="cte__pergunta-q">{{ p.texto }}</span><span v-if="p.apoio" class="cte__pergunta-a">{{ p.apoio }}</span></span>
                <svg class="cte__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
              </button>
              </template>
            </section>
            <section v-if="doPregao.length" class="cte__cartao" aria-labelledby="cte-pregao">
              <h2 id="cte-pregao" class="cte__cartao-titulo">{{ diaDaBolsa ? `No pregão de ${diaDaBolsa}` : 'No pregão' }}</h2>
              <button v-for="p in doPregao" :key="p.texto" type="button" class="cte__pergunta" @click="perguntar(p.texto)">
                <ChatLogoDoAtivo v-if="p.ticker" :ticker="p.ticker" :tamanho="36" :raio="11" />
                <span v-else class="cte__ico" aria-hidden="true"><MolduraIcone :nome="p.icone ?? 'mercado'" :tamanho="18" /></span>
                <span class="cte__pergunta-txt"><span class="cte__pergunta-q">{{ p.texto }}</span><span v-if="p.apoio" class="cte__pergunta-a">{{ p.apoio }}</span></span>
                <svg class="cte__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
              </button>
            </section>
          </div>

          <!-- quem tem conta: as conversas de antes -->
          <section v-if="montada && isAuthenticated && (recentes.length || sessionsLoading)" class="cte__continua" aria-labelledby="cte-continua">
            <div class="cte__continua-cab">
              <h2 id="cte-continua" class="cte__continua-titulo">Continue de onde parou</h2>
              <button type="button" class="cte__ver" @click="alternarHistorico">Ver todas</button>
            </div>
            <div class="cte__antigas">
              <template v-if="!recentes.length">
                <div v-for="k in 3" :key="k" class="cte__antiga cte__antiga--esq" aria-hidden="true">
                  <NuSkeleton variant="line" height="10px" width="52px" radius="pill" /><NuSkeleton variant="line" height="14px" width="82%" radius="pill" />
                </div>
              </template>
<template v-else>
              <button v-for="s in recentes" :key="s.id" type="button" class="cte__antiga" @click="abrirSessao(s.id)">
                <span class="cte__antiga-dia">{{ diaDaConversa(s.updatedAt || s.createdAt) }}</span>
                <span class="cte__antiga-titulo">{{ (s.title ?? '').trim() || 'Conversa sem título' }}</span>
              </button>
              </template>
            </div>
          </section>

          <!-- o visitante: o convite (sem resposta grátis; o limite é decisão em aberto do dono) -->
          <section v-if="visitante" class="cte__convite" aria-labelledby="cte-convite">
            <span class="cte__convite-ico" aria-hidden="true"><ChatBandeira :largura="22" cor="var(--nu-blue)" /></span>
            <div class="cte__convite-txt">
              <h2 id="cte-convite" class="cte__convite-titulo">Converse sobre o seu dinheiro</h2>
              <!-- a conversa é de quem assina (07/12/2026): o texto não promete conversa grátis com a conta -->
              <p class="cte__convite-p">A Aportou responde sobre o mercado e, juntando os seus bancos, sobre a sua carteira. O primeiro passo é a sua conta.</p>
            </div>
            <div class="cte__convite-acoes">
              <NuBotaoSeta variante="azul" tamanho="m" class="cte__criar" @click="criarConta">Criar conta grátis</NuBotaoSeta>
              <p class="cte__ja">Já tem conta? <NuxtLink to="/login?redirect=/conversa" class="cte__entrar">Entrar</NuxtLink></p>
            </div>
          </section>

          <p class="cte__nota cte__nota--vazio">{{ nota }}</p>
        </div>
      </div>
    </template>

    <!-- ——— em andamento (X1Chat, X1Chat_cel) ——— -->
    <div v-else class="cte__tela">
      <header class="cte__cab">
        <button type="button" class="cte__redondo cte__voltar" aria-label="Voltar" @click="voltar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span class="cte__marca" aria-hidden="true"><MarcaCorte :largura="15" cor="var(--nu-blue-on-dark)" /></span>
        <div class="cte__cab-txt">
          <h1 class="cte__titulo" :title="titulo">{{ titulo }}</h1>
          <p v-if="!historico" class="cte__sobre">{{ sobre }}</p>
        </div>
        <div class="cte__cab-acoes">
          <button type="button" class="cte__nova" @click="novaConversa">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Nova conversa
          </button>
          <button type="button" class="cte__redondo cte__nova-cel" aria-label="Nova conversa" @click="novaConversa">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h8" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" /></svg>
          </button>
          <button
            v-if="isAuthenticated" type="button" class="cte__redondo cte__mais" :class="{ 'cte__redondo--on': historico }"
            :aria-pressed="historico" aria-label="Conversas anteriores" title="Conversas anteriores" @click="alternarHistorico"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="18.5" cy="12" r="1.6" /></svg>
          </button>
        </div>
      </header>

      <div class="cte__palco">
        <ChatFundo />
        <div ref="rolo" class="cte__rolo">
          <div class="cte__fio">
            <ChatHistorico
              v-if="historico" class="cte__historico"
              :sessions="sessions" :carregando="sessionsLoading" :ativa-id="sessionId"
              @abrir="abrirSessao" @apagar="chat.deleteSession"
            />
            <ChatFio v-else :selo="selo" :login-href="loginHref" @followup="onFollowup" @escolher="onEscolha" @tentar="onTentar" />
          </div>
        </div>
      </div>

      <footer class="cte__pe">
        <NuConversa :largura="760" placeholder="Responda ou pergunte" :sugestoes="false" />
        <p class="cte__nota">{{ nota }}</p>
      </footer>
    </div>
  </div>
</template>

<style scoped>
/* ——— antes de perguntar ——— */
.cte__saudacao { padding: 34px 0 0; text-align: center; }
.cte__h1 { margin: 0; color: var(--nu-white); font-size: clamp(30px, 3.4vw, 46px); font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; }
.cte__apoio { margin: 12px 0 0; color: var(--nu-azul-apoio); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.4; }
.cte__baixo { position: relative; z-index: 2; isolation: isolate; padding: 0 var(--nu-coluna) 40px; }
.cte__coluna { max-width: 1080px; margin: 0 auto; }

.cte__cartoes { display: flex; gap: 16px; margin-top: 48px; }
.cte__cartao {
  flex: 1; min-width: 0; padding: 16px 8px 8px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
  animation: nu-t4in .9s cubic-bezier(.2, .8, .2, 1) .5s both;
}
.cte__cartao-titulo { margin: 0 12px 6px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); letter-spacing: 0; }
.cte__pergunta {
  display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 12px; border: 0; border-radius: var(--nu-r-cartao-p); background: transparent;
  font: inherit; color: var(--nu-ink); text-align: left; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cte__pergunta:hover { background: var(--nu-page); }
.cte__pergunta:hover .cte__seta { transform: translateX(2px); color: var(--nu-ink); }
.cte__pergunta:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.cte__ico { width: 36px; height: 36px; flex: none; border-radius: var(--nu-r-tag); background: var(--nu-painel); color: var(--nu-ink); display: grid; place-items: center; }
.cte__pergunta-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.cte__pergunta-q { font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.35; }
.cte__pergunta-a { color: var(--nu-gray); font-size: 13px; line-height: 1.35; font-variant-numeric: tabular-nums; }
.cte__seta { flex: none; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-media) var(--nu-ease-cor); }
.cte__esq { display: flex; flex-direction: column; }
.cte__esq-linha { display: flex; align-items: center; gap: 12px; padding: 10px 12px; }
.cte__esq-txt { flex: 1; display: flex; flex-direction: column; gap: 8px; }

.cte__continua {
  margin-top: 24px; padding: 18px 20px 20px; border-radius: var(--nu-r-cartao-m); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra);
  animation: nu-t4in .9s cubic-bezier(.2, .8, .2, 1) .6s both;
}
.cte__continua-cab { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.cte__continua-titulo { margin: 0; font-size: 17px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.cte__ver { border: 0; padding: 4px 2px; background: transparent; font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-blue-text); cursor: pointer; border-radius: var(--nu-r-tag-p); }
.cte__ver:hover { text-decoration: underline; text-underline-offset: 3px; }
.cte__ver:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cte__antigas { display: flex; gap: 12px; margin-top: 12px; }
.cte__antiga {
  flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; padding: 16px 18px; border: 0; border-radius: var(--nu-r-cartao-p);
  background: var(--nu-lateral); box-shadow: inset 0 0 0 1px var(--nu-line-2); font: inherit; color: var(--nu-ink); text-align: left; cursor: pointer;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida);
}
.cte__antiga:hover { box-shadow: inset 0 0 0 1px var(--nu-line), var(--nu-cartao-sombra); transform: translateY(-1px); }
.cte__antiga:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cte__antiga--esq { cursor: default; gap: 10px; }
.cte__antiga-dia { color: var(--nu-gray); font-size: 13px; }
.cte__antiga-titulo { font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

.cte__convite {
  display: flex; align-items: center; gap: 16px; margin-top: 24px; padding: 20px 22px; border-radius: var(--nu-r-cartao-m);
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra), 0 0 0 1.5px color-mix(in srgb, var(--nu-blue) 18%, transparent);
  animation: nu-t4in .9s cubic-bezier(.2, .8, .2, 1) .6s both;
}
.cte__convite-ico { width: 44px; height: 44px; flex: none; border-radius: var(--nu-r-tag); background: var(--nu-blue-bg); display: grid; place-items: center; }
.cte__convite-txt { flex: 1; min-width: 0; }
.cte__convite-titulo { margin: 0; font-size: 16px; font-weight: var(--nu-w-medio); letter-spacing: -0.005em; }
.cte__convite-p { margin: 4px 0 0; color: var(--nu-gray); font-size: 14px; line-height: 1.45; }
.cte__convite-acoes { flex: none; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.cte__entrar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cte__ja { margin: 0; color: var(--nu-gray); font-size: 13.5px; }
.cte__entrar { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); }
.cte__entrar:hover { text-decoration: underline; text-underline-offset: 3px; }

/* a legenda quieta do site (a do NuPeMeta quieto: 13,5 cinza, sem fio), centrada sob o campo como no X1Chat */
.cte__nota { margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-legenda); line-height: 1.45; text-align: center; }
.cte__nota--vazio { width: fit-content; margin: 28px 0 0 auto; padding: 2px 8px; border-radius: var(--nu-r-tag); background: var(--nu-page); text-align: right; }

/* ——— em andamento: a tela presa à janela, ao lado da lateral ——— */
.cte__tela {
  position: fixed; z-index: 30; top: 0; bottom: 0; right: 0; left: var(--nu-lateral-w);
  display: flex; flex-direction: column; background: var(--nu-page);
}
.cte__cab {
  position: relative; z-index: 2; flex: none; height: 64px; padding: 0 32px 0 40px; display: flex; align-items: center; gap: 10px;
  background: var(--nu-page); border-bottom: 1px solid var(--nu-band);
}
.cte__cab-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.cte__titulo { margin: 0; color: var(--nu-ink); font-size: 17px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cte__sobre { margin: 0; color: var(--nu-gray); font-size: 13px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cte__cab-acoes { flex: none; display: flex; align-items: center; gap: 8px; }
.cte__nova {
  height: 36px; padding: 0 14px 0 10px; border-radius: var(--nu-r-pill); border: 1px solid var(--nu-line); background: transparent;
  display: flex; align-items: center; gap: 6px; font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-ink); cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cte__nova:hover { background: var(--nu-white); }
.cte__redondo {
  width: 36px; height: 36px; flex: none; border: 0; border-radius: 50%; padding: 0; background: transparent; color: var(--nu-gray);
  display: grid; place-items: center; cursor: pointer; transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.cte__redondo:hover, .cte__redondo--on { background: var(--nu-band); color: var(--nu-ink); }
:is(.cte__nova, .cte__redondo):focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cte__voltar, .cte__marca, .cte__nova-cel { display: none; }
.cte__marca { width: 30px; height: 30px; flex: none; border-radius: 50%; background: var(--nu-ink); place-items: center; }

.cte__palco { position: relative; isolation: isolate; flex: 1; min-height: 0; }
.cte__rolo { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; }
.cte__fio { width: min(720px, 100% - 48px); margin: 0 auto; padding: 28px 0 56px; }
.cte__historico { padding: 8px; border-radius: var(--nu-r-cartao-g); background: var(--nu-page); }

.cte__pe { position: relative; z-index: 2; flex: none; padding: 20px 24px 20px; margin-top: -36px; background: linear-gradient(180deg, transparent 0%, var(--nu-page) 40%); }

@media (max-width: 1023px) {
  .cte__cartoes { flex-direction: column; margin-top: 32px; }
  .cte__antigas { flex-direction: column; }
  .cte__convite { flex-direction: column; align-items: stretch; text-align: left; }
  .cte__convite-acoes { align-items: stretch; }
  .cte__saudacao { padding-top: 20px; }
  .cte__apoio { font-size: 15px; }
  .cte__nota--vazio { margin: 24px auto 0; text-align: center; }

  /* no celular a conversa cobre o topo fino e a barra de baixo (X1Chat_cel); com o
     teclado aberto, o quadro encolhe para a área visível (useChatTeclado) e a caixa
     fica logo acima dele */
  .cte__tela { left: 0; z-index: 45; top: var(--chat-vv-topo, 0px); bottom: auto; height: var(--chat-vv-alto, 100dvh); }
  .cte__cab { height: calc(56px + env(safe-area-inset-top)); padding: env(safe-area-inset-top) 8px 0 4px; gap: 6px; }
  .cte__voltar, .cte__nova-cel { display: grid; width: 44px; height: 44px; color: var(--nu-ink); }
  .cte__marca { display: grid; }
  .cte__titulo { font-size: 16px; }
  .cte__sobre, .cte__nova { display: none; }
  .cte__mais { width: 44px; height: 44px; }
  .cte__fio { width: calc(100% - 28px); padding-top: 16px; }
  .cte__pe { padding: 16px 12px calc(10px + env(safe-area-inset-bottom)); }
  .cte__pe .cte__nota { margin-top: 10px; font-size: 12.5px; }
}
</style>

<style>
/* a conversa em andamento ocupa a janela: a página por baixo não rola */
html.nu-conversa-cheia { overflow: hidden; }
</style>
