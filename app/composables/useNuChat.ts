/**
 * Chat Redentia AI (PR9 /busca) — consumidor SSE do chat-service + sessões.
 *
 * Contratos (extraídos do código real do chat-service, validados por curl
 * 2026-07-12: POST /stream anônimo → 401 {error:'auth_required'}; GET
 * /sessions com X-Client-Id novo → {sessions:[]}):
 *  - POST /stream: body { message, sessionId (OMITIDO no 1º envio — nunca
 *    null), tenantSlug:'redentia' }; sem `tier` (plano único, 07/11/2026: o
 *    chat-service usa 'basic' quando ele falta); Bearer sanctum (logado) +
 *    X-Client-Id; SSE com eventos tipados; heartbeats ':' ignorados; frame
 *    ruim NUNCA derruba o stream.
 *  - Sessões server-side: banco é a fonte de verdade (decisão 2026-06-26) —
 *    NADA de thread em localStorage. Título é gerado pelo servidor no fim do
 *    turno → re-listamos depois do message.end.
 *  - Resolução de URL (padrão Atlas): browser usa chatDirectUrl quando setado
 *    (evita o proxy Vercel bufferizar SSE); senão o proxy same-origin /api/chat.
 *  - Label é SEMPRE "Redentia AI" — modelo/tier nunca vazam pra UI.
 *
 * Estado em useState (compartilhado entre page/hero/chat-view — um único
 * contexto de chat no app).
 */

import { type AtivoDoChat, ativoDoCartao, juntarAtivo } from '~/utils/chat-ativos'
import type { ContextoDoChat } from '~/composables/useChatPainel'
import { anexosDoTurno, guardarPerguntaDoGate, MAX_CONTEXTOS, routeContextDaRota } from '~/utils/chat-painel'
import { aplicarEventoDeForma, desenhoDaForma, ehCartaoDeAtivo, ehFigurinha, formaDoBloco, motorDoBloco, motorDoEvento, temFormaParaDesenhar, type MensagemComForma } from '~/types/chat-pecas'
import { aplicarEventoDeCartoes, cartoesDoBloco, type ConferentesDosCartoes, type MensagemComCartoes } from '~/utils/chat-cartoes'

/** Os conferentes do contrato do cartão e da figurinha (utils/chat-cartoes.ts recebe por parâmetro). */
const CONFERIR_CARTOES: ConferentesDosCartoes = { cartao: ehCartaoDeAtivo, figurinha: ehFigurinha }

export interface NuChatCitation {
  id?: number
  title: string
  publisher: string
  url?: string
  type?: string
  /** data de publicação (citation.add traz source.publishedAt): o selo "Money Times · 02/10" */
  publishedAt?: string
}

/**
 * Uma mensagem do painel. A forma da resposta (types/chat-pecas.ts): `pecas`,
 * `botoes`, `lista` e `escolha` na do assistente; `reacao` na da pessoa. Os
 * cartões de ativo e a figurinha (utils/chat-cartoes.ts): `cartoesDeAtivo` e
 * `figurinha` na do assistente.
 */
export interface NuChatMsg extends MensagemComForma, MensagemComCartoes {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations: NuChatCitation[]
  followups: string[]
  /** erro recuperável exibido no corpo da mensagem (nunca spinner eterno) */
  error?: string | null
  /** sessão sanctum morreu no meio — a UI mostra CTA de login */
  authExpired?: boolean
  /**
   * O erro não tem "Tentar de novo" (07/12/2026): a conversa barrada na
   * assinatura (o quiz já abriu). Rede, limite, resposta interrompida e falha
   * do servidor têm.
   */
  semNovaTentativa?: boolean
  /** a conversa antiga que não abriu: o "Tentar de novo" a reabre */
  sessaoQueFalhou?: string
  done?: boolean
  /** os pedaços da página que foram junto da pergunta (chips na bolha) */
  contextos?: Array<{ rotulo: string; tipo?: string }>
  /** os ativos que a IA consultou (asset.card): o chip com o preço e a variação */
  ativos?: AtivoDoChat[]
}

/** Opções de um envio vindo do painel (02/11/2026). */
export interface NuChatSendOpts {
  /** pedaços da página anexados (useChatPainel): vão como attachments de texto */
  contextos?: ContextoDoChat[]
  /** a página de onde a pergunta saiu (routeContext do chat-service) */
  rota?: string
}

/** Uma conversa passada, como vem do GET /sessions (mais recente primeiro). */
export interface NuChatSession {
  id: string
  title: string | null
  tier: string
  pinned: boolean
  createdAt: string
  updatedAt: string
}

function hostOf(url?: string): string {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Id estável por device (anônimo e logado) — SSR-safe. */
function chatClientId(): string {
  if (import.meta.server) return ''
  const KEY = 'redentia_chat_client_id'
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`
    localStorage.setItem(KEY, id)
  }
  return id
}

// Um único contexto de chat no app → um único stream ativo (module-level é
// seguro: só é escrito em código client-side).
let abortCtl: AbortController | null = null
let idc = 0
const uid = () => `m${Date.now().toString(36)}${idc++}`

export function useNuChat() {
  const cfg = useRuntimeConfig()
  const { token, isAuthenticated, clearSession } = useAuthState()
  const assinatura = useAssinatura()

  const messages = useState<NuChatMsg[]>('nu:chat:messages', () => [])
  const streaming = useState<boolean>('nu:chat:streaming', () => false)
  const sessionId = useState<string | null>('nu:chat:session-id', () => null)
  const sessions = useState<NuChatSession[]>('nu:chat:sessions', () => [])
  const sessionsLoading = useState<boolean>('nu:chat:sessions-loading', () => false)
  const loadingSessionId = useState<string | null>('nu:chat:loading-session', () => null)

  /** tools em execução no turno atual (tool.start/tool.result). */
  const toolsActive = useState<number>('nu:chat:tools-active', () => 0)

  /** indicador "pensando": stream vivo e (resposta ainda sem texto OU tool
   *  rodando no meio do turno — o contrato manda manter a atividade viva). */
  const thinking = computed(() => {
    if (!streaming.value) return false
    if (toolsActive.value > 0) return true
    const last = messages.value[messages.value.length - 1]
    return !!last && last.role === 'assistant' && last.content === '' && !last.error && !temFormaParaDesenhar(last) && !last.cartoesDeAtivo
  })

  /** só exibe URL http(s) — citation vem de LLM/tool, nunca confiar no esquema. */
  function safeUrl(u?: string): string | undefined {
    return u && /^https?:\/\//i.test(u) ? u : undefined
  }

  function apiUrl(path: string): string {
    const direct = (cfg.public as { chatDirectUrl?: string }).chatDirectUrl
    return import.meta.client && direct ? `${direct}${path}` : `/api/chat${path}`
  }

  function buildHeaders(json = false): Record<string, string> {
    const h: Record<string, string> = {}
    if (json) h['Content-Type'] = 'application/json'
    if (token.value) h.Authorization = `Bearer ${token.value}`
    const cid = chatClientId()
    if (cid) h['X-Client-Id'] = cid
    return h
  }

  /** a mensagem da pessoa que abriu o turno de `a` (recebe a reação) */
  function perguntaDe(a: NuChatMsg): NuChatMsg | undefined {
    const i = messages.value.indexOf(a)
    const antes = i > 0 ? messages.value[i - 1] : undefined
    return antes?.role === 'user' ? antes : undefined
  }

  /** onde o chat serve as figurinhas (GET /figurinhas/<chave>.webp), pelo mesmo caminho das outras chamadas */
  function baseDasFigurinhas(): string {
    return apiUrl('/figurinhas')
  }

  function onEvent(a: NuChatMsg, name: string, data: any) {
    // peca / reacao / botoes / lista: a forma da resposta (types/chat-pecas.ts)
    if (aplicarEventoDeForma(a, perguntaDe(a), name, data)) return
    // ativos / figurinha: os cartões de ativo e a figurinha (utils/chat-cartoes.ts)
    if (aplicarEventoDeCartoes(a, name, data, baseDasFigurinhas(), CONFERIR_CARTOES)) return
    switch (name) {
      case 'session.start':
        // Fixa a sessão do 1º turno; tier/tierLabel/model NUNCA vão pra UI.
        if (!sessionId.value) sessionId.value = data.sessionId ?? null
        // o motor do turno: só o 'novo' corta a resposta em bolhas (ausente = 'atual')
        a.motor = motorDoEvento(data)
        break
      case 'text.delta':
        a.content += data.content ?? ''
        break
      case 'reasoning.delta':
        // mantém o "pensando" vivo (conteúdo do raciocínio não renderiza)
        break
      case 'citation.add': {
        const src = data.source ?? data
        const key: string = src?.url || `${src?.title ?? ''}|${src?.publisher ?? ''}`
        if (!key || a.citations.some((c) => (c.url || `${c.title}|${c.publisher}`) === key)) break
        a.citations.push({
          id: typeof data.id === 'number' ? data.id : undefined,
          title: src?.title || hostOf(src?.url) || 'Fonte',
          publisher: src?.publisher || hostOf(src?.url) || '',
          url: safeUrl(src?.url),
          type: src?.type,
          ...(typeof src?.publishedAt === 'string' && src.publishedAt ? { publishedAt: src.publishedAt } : {}),
        })
        break
      }
      case 'asset.card':
        a.ativos = juntarAtivo(a.ativos ?? [], ativoDoCartao(data))
        break
      case 'followups':
        a.followups = Array.isArray(data.suggestions)
          ? data.suggestions.filter((s: unknown): s is string => typeof s === 'string')
          : []
        break
      case 'tool.start':
        toolsActive.value++
        break
      case 'tool.result':
        toolsActive.value = Math.max(0, toolsActive.value - 1)
        break
      case 'message.end':
        a.done = true
        break
      case 'error':
        if (data?.code === 'assinatura_necessaria') {
          a.error = 'A conversa é de quem assina a Aportou.'
          a.semNovaTentativa = true
          const pergunta = [...messages.value].reverse().find((m) => m.role === 'user')?.content
          if (import.meta.client && pergunta) guardarPerguntaDoGate(localStorage, pergunta, [], Date.now())
          assinatura.recusado('chat')
          break
        }
        a.error = data.message || 'Não consegui terminar esta resposta.'
        break
      // form.show / action.propose / artifact.* / goal.* /
      // decision.* / research.* / scenario.* / preexec.* / alert.* /
      // portfolio.* / context.probe: ignorados em silêncio (contrato PR9).
    }
  }

  function handleFrame(a: NuChatMsg, raw: string) {
    let name = 'message'
    const dataLines: string[] = []
    for (const line of raw.split('\n')) {
      if (line.startsWith(':')) continue // heartbeat
      if (line.startsWith('event:')) name = line.slice(6).trim()
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
    }
    if (!dataLines.length) return
    let data: any
    try {
      data = JSON.parse(dataLines.join('\n'))
    } catch {
      return // frame malformado não derruba o stream
    }
    try {
      onEvent(a, name, data)
    } catch (err) {
      console.error('[nu-chat] onEvent falhou em', name, err)
    }
  }

  /** Envia a pergunta. Devolve false quando ela não saiu (gate da assinatura,
   *  stream já em curso): o painel devolve o texto ao campo. */
  async function send(text: string, opts: NuChatSendOpts = {}): Promise<boolean> {
    const msg = text.trim()
    if (!msg || streaming.value) return false

    // A IA é paga (plano único, 31/10/2026): quem não assina vê a folha do
    // o quiz da assinatura em vez do envio (ChatPainel), antes de qualquer gasto de IA.
    if (!(await assinatura.garantirAcesso('chat'))) {
      // a pergunta espera a assinatura: a folha mostra e o painel a retoma
      if (import.meta.client) guardarPerguntaDoGate(localStorage, msg, opts.contextos ?? [], Date.now())
      return false
    }
    if (streaming.value) return false

    // Os pedaços da página vão como attachments de texto: o servidor dobra o
    // texto na mensagem que o modelo lê e guarda só a prosa + os nomes.
    const contextos = (opts.contextos ?? []).slice(0, MAX_CONTEXTOS)
    const attachments = contextos.length ? anexosDoTurno(contextos) : null
    const routeContext = opts.rota ? routeContextDaRota(opts.rota) : null

    messages.value.push({
      id: uid(), role: 'user', content: msg, citations: [], followups: [],
      ...(contextos.length ? { contextos: contextos.map((c) => ({ rotulo: c.rotulo, tipo: c.tipo })) } : {}),
    })
    const a: NuChatMsg = { id: uid(), role: 'assistant', content: '', citations: [], followups: [], error: null, motor: 'atual' }
    messages.value.push(a)
    // referência REATIVA (o push envolve o objeto em proxy — mutar `a` cru não renderiza)
    const live = messages.value[messages.value.length - 1]!

    streaming.value = true
    abortCtl = new AbortController()
    toolsActive.value = 0

    try {
      const res = await fetch(apiUrl('/stream'), {
        method: 'POST',
        headers: { ...buildHeaders(true), Accept: 'text/event-stream' },
        credentials: 'include',
        signal: abortCtl.signal,
        body: JSON.stringify({
          message: msg,
          // NUNCA mandar sessionId null — omitido no 1º envio
          ...(sessionId.value ? { sessionId: sessionId.value } : {}),
          tenantSlug: 'redentia',
          ...(attachments ? { attachments } : {}),
          ...(routeContext ? { routeContext } : {}),
        }),
      })

      if (!res.ok) {
        let payload: any = null
        try { payload = await res.json() } catch { /* corpo não-JSON */ }
        if (ehAssinaturaNecessaria(res.status, payload)) {
          // gate do servidor: a mensagem não foi aceita → tira o par e abre a folha
          messages.value.splice(messages.value.length - 2, 2)
          assinatura.recusado('chat')
          return false
        }
        if (res.status === 401) {
          // Token sanctum morreu no meio da sessão — o gate da página já
          // barrou o anônimo antes de qualquer gasto de IA.
          clearSession()
          live.error = 'Sua sessão expirou. Entre de novo para continuar a conversa.'
          live.authExpired = true
        } else if (res.status === 429) {
          live.error = payload?.message || 'Muitas perguntas em pouco tempo. Espere um minuto.'
        } else {
          live.error = payload?.message || payload?.error || 'Não consegui falar com a Aportou agora.'
        }
        return true
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('sem corpo de stream')
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx
        while ((idx = buffer.indexOf('\n\n')) !== -1) {
          handleFrame(live, buffer.slice(0, idx))
          buffer = buffer.slice(idx + 2)
        }
      }
      buffer += decoder.decode() // flush de multibyte partido no último chunk
      if (buffer.trim()) handleFrame(live, buffer)

      // Reader fechou SEM message.end → fim truncado (nunca spinner eterno).
      if (!live.done && !live.error) {
        live.error = 'A resposta parou no meio do caminho.'
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        // abort = conclusão silenciosa; resposta vazia não vira linha morta
        if (!live.content && !live.error && !temFormaParaDesenhar(live)) {
          const i = messages.value.indexOf(live)
          if (i !== -1) messages.value.splice(i, 1)
        }
      } else if (!live.error) {
        live.error = 'Sem conexão com a Aportou. Confira a sua internet.'
      }
    } finally {
      streaming.value = false
      toolsActive.value = 0
      abortCtl = null
      // Título da sessão é gerado no servidor no fim do turno — re-lista.
      if (live.done && isAuthenticated.value) void loadSessions()
    }
    return true
  }

  function stop() {
    abortCtl?.abort()
    abortCtl = null
  }

  function newConversation() {
    stop()
    messages.value = []
    sessionId.value = null
  }

  // Logado = cross-device; anônimo (X-Client-Id) = sessões do device.
  // O endpoint nunca 401a aqui.
  async function loadSessions() {
    sessionsLoading.value = true
    try {
      const r = await $fetch<{ sessions: NuChatSession[] }>(apiUrl('/sessions'), {
        headers: buildHeaders(),
        credentials: 'include',
      })
      sessions.value = Array.isArray(r?.sessions) ? r.sessions : []
    } catch {
      sessions.value = []
    } finally {
      sessionsLoading.value = false
    }
  }

  /**
   * Reabre uma conversa: colapsa runs consecutivos do mesmo role e, em blocos
   * assistant, mantém só o de MAIOR content (iterações de tool repetem intros
   * — padrão dos 2 apps).
   */
  async function openSession(id: string): Promise<boolean> {
    stop()
    loadingSessionId.value = id
    try {
      const r = await $fetch<{
        session: { id: string }
        messages: Array<{ id: string; role: string; content: string | null; citations?: any[]; createdAt?: string; meta?: any }>
      }>(apiUrl(`/sessions/${id}`), { headers: buildHeaders(), credentials: 'include' })

      // linha de abertura (meta.hidden) é instrução do app, não fala da pessoa
      const visible = (r.messages || []).filter((m) => (m.role === 'user' && !m.meta?.hidden) || m.role === 'assistant')
      const out: NuChatMsg[] = []
      let i = 0
      while (i < visible.length) {
        const role = visible[i]!.role
        let j = i
        while (j < visible.length && visible[j]!.role === role) j++
        const block = visible.slice(i, j)
        if (role === 'user') {
          for (const m of block) {
            const t = (m.content ?? '').trim()
            // os chips do contexto voltam dos nomes em meta.attachments
            const anexos = Array.isArray(m.meta?.attachments) ? m.meta.attachments : []
            const contextos = anexos
              .filter((x: any) => typeof x?.name === 'string' && x.kind === 'text')
              .map((x: any) => ({ rotulo: x.name as string }))
            if (t) out.push({ id: m.id || uid(), role: 'user', content: t, citations: [], followups: [], ...(contextos.length ? { contextos } : {}) })
          }
        } else {
          const withText = block.filter((m) => (m.content ?? '').trim().length > 0)
          // a forma do turno (meta.forma): a reação vai na bolha da pessoa que abriu o turno
          const forma = formaDoBloco(block.map((m) => m.meta))
          const pergunta = out[out.length - 1]
          if (forma?.reacao && pergunta?.role === 'user') pergunta.reacao = forma.reacao
          const desenho = {
            ...desenhoDaForma(forma),
            ...cartoesDoBloco(block.map((m) => m.meta), baseDasFigurinhas(), CONFERIR_CARTOES),
            motor: motorDoBloco(block.map((m) => m.meta)),
          }
          if (withText.length) {
            const chosen = withText.reduce((p, q) => ((q.content ?? '').length > (p.content ?? '').length ? q : p))
            const citations: NuChatCitation[] = Array.isArray(chosen.citations)
              ? chosen.citations.map((c: any) => {
                  const s = c?.source ?? c
                  return {
                    id: typeof c?.id === 'number' ? c.id : undefined,
                    title: s?.title || hostOf(s?.url) || 'Fonte',
                    publisher: s?.publisher || hostOf(s?.url) || '',
                    url: safeUrl(s?.url),
                    type: s?.type,
                    ...(typeof s?.publishedAt === 'string' && s.publishedAt ? { publishedAt: s.publishedAt } : {}),
                  }
                })
              : []
            out.push({ id: chosen.id || uid(), role: 'assistant', content: chosen.content ?? '', citations, followups: [], done: true, ...desenho })
          } else if (temFormaParaDesenhar(desenho) || desenho.cartoesDeAtivo) {
            // a resposta só de peça (sem texto) também volta
            out.push({ id: block[block.length - 1]!.id || uid(), role: 'assistant', content: '', citations: [], followups: [], done: true, ...desenho })
          }
        }
        i = j
      }

      messages.value = out
      sessionId.value = r.session?.id ?? id
      return true
    } catch {
      // falha nunca é silenciosa: a thread mostra o erro no lugar do vazio
      messages.value = [{
        id: uid(), role: 'assistant', content: '', citations: [], followups: [],
        error: 'Não consegui abrir esta conversa. Ela continua guardada.',
        sessaoQueFalhou: id,
      }]
      sessionId.value = null
      return false
    } finally {
      loadingSessionId.value = null
    }
  }

  /** Exclusão otimista; se era a conversa ativa, aborta o stream e zera a
   *  thread (design). Rollback COMPLETO no erro — nada se perde em silêncio. */
  async function deleteSession(id: string) {
    const prev = sessions.value
    const wasActive = sessionId.value === id
    const prevMessages = wasActive ? messages.value : null
    const prevSessionId = sessionId.value
    sessions.value = prev.filter((s) => s.id !== id)
    if (wasActive) {
      stop() // não deixa o stream escrever numa thread órfã
      messages.value = []
      sessionId.value = null
    }
    try {
      await $fetch(apiUrl(`/sessions/${id}`), { method: 'DELETE', headers: buildHeaders(), credentials: 'include' })
    } catch {
      sessions.value = prev // rollback — deletar nunca perde histórico em silêncio
      if (wasActive && prevMessages) {
        messages.value = prevMessages
        sessionId.value = prevSessionId
      }
    }
  }

  /**
   * O "Tentar de novo" de uma resposta que falhou (07/12/2026): tira do fio a
   * resposta com erro e a pergunta que a abriu, e devolve o texto da pergunta
   * para quem chamou mandar de novo pelos portões de sempre (o painel). Sem
   * isso a pergunta apareceria duas vezes. Só a ÚLTIMA resposta, fora do stream.
   */
  function retirarFalha(id: string): string | null {
    if (streaming.value) return null
    const lista = messages.value
    const i = lista.findIndex((m) => m.id === id)
    if (i === -1 || i !== lista.length - 1 || lista[i]!.role !== 'assistant' || !lista[i]!.error) return null
    const pergunta = i > 0 && lista[i - 1]!.role === 'user' ? lista[i - 1]! : null
    if (!pergunta) return null
    messages.value = lista.slice(0, i - 1)
    return pergunta.content
  }

  return {
    messages, streaming, thinking, sessionId,
    sessions, sessionsLoading, loadingSessionId,
    send, stop, newConversation, loadSessions, openSession, deleteSession, retirarFalha,
  }
}
