import { cabecalhosAtribuicaoDaSessao, caminhoCriaConta } from '../utils/atribuicao.ts'

/**
 * Cliente API central (padrão herdado do Atlas):
 *  - publicFetch: endpoints públicos do Laravel via proxy same-origin /api/backend
 *  - authFetch:   + Bearer sanctum; 401/403 limpa a sessão e manda pro /login
 *                 preservando o destino (?redirect=). Em páginas PÚBLICAS que
 *                 só enriquecem a UI quando há sessão (ex.: favoritos no
 *                 /teses), passe { redirectOnAuthError: false } — token
 *                 expirado então só limpa a sessão, sem expulsar o visitante.
 * Tudo same-origin → CORS não existe. SSR usa o proxy do Nitro igualmente.
 *
 * Pedido que cria conta (verify do PIN, Google, cadastro por senha) leva
 * `X-Redentia-Attribution` quando a sessão guardou origem. O backend pode
 * ignorar o header. Quem chama também pode passar o mesmo header: o valor
 * é o da sessão, e o do caller vence se for outro.
 */
// Só leituras simultâneas do mesmo navegador e da mesma sessão. Nunca
// persiste preferências, falhas ou uma promessa entre requests do servidor.
let preferencias: { sessao: string; leitura: Promise<unknown> } | null = null

export function useApi() {
  const { token, clearSession } = useAuthState()
  const route = useRoute()

  const base = '/api/backend'

  function publicFetch<T>(path: string, opts: Parameters<typeof $fetch>[1] = {}) {
    return $fetch<T>(`${base}${path}`, {
      ...opts,
      headers: {
        Accept: 'application/json',
        ...(caminhoCriaConta(path) ? cabecalhosAtribuicaoDaSessao() : {}),
        ...(opts.headers ?? {}),
      },
    })
  }

  function authFetch<T>(
    path: string,
    opts: Parameters<typeof $fetch>[1] = {},
    { redirectOnAuthError = true }: { redirectOnAuthError?: boolean } = {},
  ) {
    const sessao = token.value
    const deAvisos = import.meta.client && path.startsWith('/me/notification-preferences')
    const leitura = deAvisos && path === '/me/notification-preferences' && !opts.method && !redirectOnAuthError && !opts.signal
    if (leitura && sessao && preferencias?.sessao === sessao) return preferencias.leitura as Promise<T>
    if (deAvisos && !leitura) preferencias = null
    const resposta = $fetch<T>(`${base}${path}`, {
      ...opts,
      headers: {
        Accept: 'application/json',
        ...(sessao ? { Authorization: `Bearer ${sessao}` } : {}),
        ...(opts.headers ?? {}),
      },
      onResponseError({ response }) {
        if (sessao !== token.value) return
        // 402/403 `assinatura_necessaria` (gate do plano único, 31/10/2026) é
        // "não assina", não sessão morta: quem chamou mostra o paywall.
        if (ehAssinaturaNecessaria(response.status, response._data)) return
        if (response.status === 401 || response.status === 403) {
          clearSession()
          if (redirectOnAuthError) {
            navigateTo(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
          }
        }
      },
    })
    if (!leitura || !sessao) return resposta
    const atual = resposta.then((r) => {
      if (sessao !== token.value) throw new Error('Sessão alterada')
      return r
    }).finally(() => {
      if (preferencias?.leitura === atual) preferencias = null
    })
    preferencias = { sessao, leitura: atual }
    return atual
  }

  return { publicFetch, authFetch }
}
