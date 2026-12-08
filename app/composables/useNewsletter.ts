import type { MagicLinkVerifyResponse } from '~/types/auth'
import { cabecalhosAtribuicaoDaSessao, dispararEventoAuth } from '../utils/atribuicao.ts'
import {
  formatoConviteValido,
  type FormatoConvite,
} from '../utils/newsletter-lugares.ts'
import {
  NEWSLETTER_SEGURA_ONBOARDING,
  aposPutNewsletter,
  statusDaResposta,
} from '../utils/newsletter-inscricao.ts'

/** Gravado no aparelho de quem assina: o convite do canto não volta para ele. */
export const NEWSLETTER_ASSINOU = 'nu:newsletter-assinou'

/**
 * Versão do texto de aceite LGPD exibido nos formulários da newsletter
 * (o aviso `legal` daqui). Muda sempre que esse texto de aceite mudar.
 * O texto atual entrou em 21/10/2026 (34fe7b17, PRs #87–#89).
 */
export const NEWSLETTER_CONSENT_VERSION = '2026-10-21'

export const ORIGENS_DA_NEWSLETTER = ['bloco', 'guias', 'rodape', 'convite'] as const
export type OrigemNewsletter = (typeof ORIGENS_DA_NEWSLETTER)[number]

/** Origem fora da lista vira `bloco`, o padrão seguro (bloco embutido no conteúdo). */
export function origemDaNewsletter(origem?: string | null): OrigemNewsletter {
  return (ORIGENS_DA_NEWSLETTER as readonly string[]).includes(origem ?? '')
    ? origem as OrigemNewsletter
    : 'bloco'
}

/** Corpo do PUT /me/notification-preferences que liga o tópico da newsletter. */
export function corpoInscricaoNewsletter(origem?: string | null) {
  return {
    topic: 'newsletter',
    email: true,
    whatsapp: false,
    consent_version: NEWSLETTER_CONSENT_VERSION,
    consent_source: origemDaNewsletter(origem),
  }
}

/**
 * Params do GA4 em `newsletter_assinatura`. `formato` separa o bloco do
 * celular do cartão do computador. Não entra no PUT: consent_source continua
 * sendo a origem, e consent_version não muda.
 */
export function paramsEventoNewsletter(origem: string | null | undefined, conta: string, formato?: string | null) {
  const fonte = origemDaNewsletter(origem)
  const params: {
    origem: OrigemNewsletter
    source: OrigemNewsletter
    conta: string
    formato?: FormatoConvite
  } = { origem: fonte, source: fonte, conta }
  const f = formatoConviteValido(formato)
  if (f) params.formato = f
  return params
}

/**
 * "O mercado da semana", a newsletter de sexta. Fica em casa desde 21/10/2026
 * (o beehiiv saiu antes de entrar): a inscrição é o tópico `newsletter` das
 * preferências de notificação do Backend, e quem envia é o newsletter:enviar,
 * que o dono dispara. O tópico mora no usuário, então assinar pede conta:
 *  - anônimo: e-mail → código no e-mail → conta e sessão → tópico ligado. É o
 *    login por e-mail do site (/auth/magic-link/*, que cria a conta). O código
 *    é o double opt-in: ninguém assina com o e-mail de outra pessoa;
 *  - logado com e-mail verificado: liga o tópico com um clique;
 *  - logado sem e-mail verificado (entrou pelo celular): confirma um e-mail
 *    pelo contact gate (/auth/me/email/*-pin) e liga.
 * Client-only: a página é cacheada na borda e a sessão só existe depois do
 * mount.
 *
 * `origem` diz de onde veio a inscrição, no PUT (`consent_source`) e no
 * evento `newsletter_assinatura` do GA4: bloco (preço teto), guias, rodape
 * ou convite. É o que mostra qual lugar traz assinante.
 * `formato` (`bloco_mobile` | `bloco_desktop`) vai só no evento, para o
 * convite. O gtag só existe depois do aceite de cookies.
 */
export function useNewsletter(origem: OrigemNewsletter = 'bloco', formato?: string | null) {
  const fonte = origemDaNewsletter(origem)
  const formatoEvento = formatoConviteValido(formato)
  const { isAuthenticated, setSession, token, clearSession } = useAuthState()
  const { publicFetch, authFetch } = useApi()
  // Enquanto a mensagem de sucesso estiver montada, o onboarding espera.
  const retencoes = useState(NEWSLETTER_SEGURA_ONBOARDING, () => 0)
  let soltarSucesso: (() => void) | null = null
  function reterOnboarding() {
    retencoes.value++
    let ativo = true
    return () => {
      if (!ativo) return
      ativo = false
      retencoes.value = Math.max(0, retencoes.value - 1)
    }
  }
  const { load: carregarConta } = useMeCliente()

  /** false enquanto a conta do logado carrega (o formulário não pisca) */
  const pronto = ref(true)
  /** e-mail verificado da conta logada; null: anônimo ou sem e-mail confirmado */
  const emailDaConta = ref<string | null>(null)
  /** logado e com o tópico já ligado */
  const assinante = ref(false)
  const etapa = ref<'email' | 'codigo' | 'ok'>('email')
  const emailPendente = ref('')
  const enviando = ref(false)
  /** Do pedido do código até o PUT da inscrição: não troca a tela pelo "já recebe". */
  const inscricaoEmCurso = ref(false)
  const erro = ref<string | null>(null)
  let falhaPut: unknown = null
  /** como terminou: conta nova, entrou numa conta que existia, ou já estava logado */
  const fim = ref<'nova' | 'entrou' | 'logado'>('logado')
  // O código pedido foi o do login (anônimo) ou o do contact gate (logado).
  let via: 'login' | 'conta' = 'login'

  // Login e logout no meio de uma carga: vale só a última.
  let rodada = 0
  async function conhecerConta() {
    const minha = ++rodada
    emailDaConta.value = null
    assinante.value = false
    if (!isAuthenticated.value) {
      pronto.value = true
      return
    }
    pronto.value = false
    const [me, prefs] = await Promise.all([
      carregarConta(),
      authFetch<Record<string, { email?: boolean }>>('/me/notification-preferences', {}, { redirectOnAuthError: false }).catch(() => null),
    ])
    if (minha !== rodada) return
    const e = me?.user.email?.trim()
    emailDaConta.value = e && me?.user.email_verified === true ? e : null
    // Um GET que volta no meio do PUT não pode mostrar sucesso antes do 200.
    if (!inscricaoEmCurso.value && etapa.value !== 'ok') {
      assinante.value = prefs?.newsletter?.email === true
    }
    pronto.value = true
  }

  function mensagem(e: unknown, fallback: string): string {
    const err = e as { statusCode?: number; status?: number; data?: { message?: unknown } } | null
    if ((err?.statusCode ?? err?.status) === 429) return 'Muitas tentativas. Aguarde um instante e tente de novo.'
    const m = err?.data?.message
    // 422 de validação do Laravel pode vir com a chave crua ('validation.email').
    return typeof m === 'string' && m.trim() && !/^validation\./.test(m) ? m.trim() : fallback
  }

  async function passo(acao: () => Promise<unknown>, fallback: string): Promise<boolean> {
    erro.value = null
    enviando.value = true
    try {
      await acao()
      return true
    }
    catch (e) {
      erro.value = mensagem(e, fallback)
      return false
    }
    finally {
      enviando.value = false
    }
  }

  async function ligarTopico(): Promise<number> {
    falhaPut = null
    try {
      const res = await $fetch.raw('/api/backend/me/notification-preferences', {
        method: 'PUT',
        body: corpoInscricaoNewsletter(fonte),
        headers: {
          Accept: 'application/json',
          ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}),
        },
      })
      return res.status
    }
    catch (e) {
      falhaPut = e
      const status = statusDaResposta(e)
      if (status === 401 || status === 403) clearSession()
      return status
    }
  }

  function concluir() {
    etapa.value = 'ok'
    try {
      localStorage.setItem(NEWSLETTER_ASSINOU, '1')
    }
    catch { /* modo privado: o convite só não fica sabendo */ }
    ;(window as any).gtag?.('event', 'newsletter_assinatura', paramsEventoNewsletter(fonte, fim.value, formatoEvento))
  }

  /** Sucesso, localStorage e GA4 só depois do 200. Até lá, enviando. */
  function aplicarInscricao(fallback: string) {
    return aposPutNewsletter(ligarTopico, {
      enviando(v) {
        enviando.value = v
        if (v) erro.value = null
      },
      sucesso() { concluir() },
      erro() { erro.value = mensagem(falhaPut, fallback) },
    })
  }

  async function assinarComConta() {
    if (enviando.value || !emailDaConta.value) return
    const segurar = reterOnboarding()
    inscricaoEmCurso.value = true
    emailPendente.value = emailDaConta.value
    fim.value = 'logado'
    const ok = await aplicarInscricao('Não conseguimos fazer a inscrição agora. Tente de novo em instantes.')
    inscricaoEmCurso.value = false
    if (ok) soltarSucesso = segurar
    else segurar()
  }

  /** `isca`: o campo que gente não vê. Veio preenchido, finge que mandou. */
  async function pedirCodigo(email: string, isca = '') {
    if (enviando.value) return
    const e = email.trim().toLowerCase()
    if (!e) return
    if (isca.trim()) {
      emailPendente.value = e
      etapa.value = 'codigo'
      return
    }
    via = isAuthenticated.value ? 'conta' : 'login'
    const ok = await passo(
      () => via === 'login'
        ? publicFetch('/auth/magic-link/request', { method: 'POST', body: { email: e } })
        : authFetch('/auth/me/email/request-pin', { method: 'POST', body: { email: e } }, { redirectOnAuthError: false }),
      'Não conseguimos enviar o código agora. Tente de novo em instantes.',
    )
    if (ok) {
      emailPendente.value = e
      etapa.value = 'codigo'
    }
  }

  async function confirmarCodigo(codigo: string) {
    if (enviando.value) return
    const pin = codigo.replace(/\D/g, '')
    if (pin.length !== 6) {
      erro.value = 'O código tem 6 números.'
      return
    }
    let entrou: 'nova' | 'entrou' | 'logado' = 'logado'
    // Antes do setSession: o onboarding não pode cobrir o "Pronto".
    const segurar = reterOnboarding()
    inscricaoEmCurso.value = true
    const ok = await passo(async () => {
      if (via === 'login') {
        const r = await publicFetch<MagicLinkVerifyResponse>('/auth/magic-link/verify', {
          method: 'POST',
          body: { email: emailPendente.value, pin },
          headers: cabecalhosAtribuicaoDaSessao(),
        })
        dispararEventoAuth('magic_link', r.is_new_user === true)
        setSession(r.access_token, { id: r.user.id, name: r.user.name ?? '', email: r.user.email ?? undefined })
        entrou = r.is_new_user ? 'nova' : 'entrou'
      }
      else {
        await authFetch('/auth/me/email/verify-pin', { method: 'POST', body: { email: emailPendente.value, pin } }, { redirectOnAuthError: false })
      }
    }, 'Não conseguimos confirmar o código. Tente de novo.')
    if (!ok) {
      inscricaoEmCurso.value = false
      segurar()
      return
    }
    // O e-mail está confirmado (e, no anônimo, a sessão aberta). Se ligar o
    // tópico falhar agora, sobra o botão de um clique com a conta.
    emailDaConta.value = emailPendente.value
    fim.value = entrou
    const inscrito = await aplicarInscricao('O e-mail está confirmado, mas a inscrição não foi feita. Tente de novo.')
    inscricaoEmCurso.value = false
    if (inscrito) soltarSucesso = segurar
    else {
      etapa.value = 'email'
      segurar()
    }
  }

  function trocarEmail() {
    erro.value = null
    etapa.value = 'email'
  }

  const confirmacao = computed(() => {
    const e = emailPendente.value
    if (fim.value === 'nova') return `Pronto. Sua conta na Aportou está criada, e O mercado da semana chega em ${e} toda sexta.`
    if (fim.value === 'entrou') return `Pronto. Você entrou na sua conta, e O mercado da semana chega em ${e} toda sexta.`
    return `Pronto. O mercado da semana chega em ${e} toda sexta.`
  })

  /** O aviso de consentimento. Quem não tem conta fica sabendo, antes do código, que ele cria uma. */
  // a sessão que a moldura desenhou (useMoldura): com um cookie morto o servidor
  // escreve o aviso de quem entrou antes de descobrir o 401, e o cliente hidrata
  // igual ao HTML antes de trocar para o de visitante
  const { logado: naTela } = useMoldura()
  const legal = computed(() => {
    if (!naTela.value) return 'Mandamos um código para confirmar o e-mail. Ao confirmar, você cria sua conta grátis na Aportou e aceita receber o e-mail semanal.'
    if (emailDaConta.value) return 'Ao assinar, você aceita receber o e-mail semanal da Aportou.'
    return 'Mandamos um código para confirmar o e-mail, que fica na sua conta. Ao confirmar, você aceita receber o e-mail semanal da Aportou.'
  })

  onMounted(() => {
    void conhecerConta()
  })
  onBeforeUnmount(() => {
    soltarSucesso?.()
    soltarSucesso = null
  })
  watch(isAuthenticated, () => {
    // A própria inscrição abre a sessão: não apaga o que ela está fazendo.
    if (etapa.value !== 'ok' && !enviando.value && !inscricaoEmCurso.value) void conhecerConta()
  })

  return { pronto, emailDaConta, assinante, etapa, emailPendente, enviando, inscricaoEmCurso, erro, confirmacao, legal, assinarComConta, pedirCodigo, confirmarCodigo, trocarEmail }
}
