import type { H3Event } from 'h3'
import type { $Fetch } from 'ofetch'
import type { NitroFetchOptions, NitroFetchRequest } from 'nitropack/types'

import {
  MARCADOR_BUILD_PROXY,
  MARCADOR_BUILD_PROXY_VALOR,
  caminhoDoProxyBackend,
} from '../utils/backend-proxy-json'

// O Nitro tipa as rotas de $fetch e raw. A instância do ofetch também expõe native.
type FetchDoServidor = typeof globalThis.$fetch & Pick<$Fetch, 'native'>
type Opcoes = NitroFetchOptions<NitroFetchRequest>

/**
 * Carimba a chave do Frontend (`X-Redentia-Front-Key`) e o IP do VISITANTE em
 * todo request que este Nitro faz ao Laravel.
 *
 * POR QUE (23/09/2026). O Laravel limita anônimos a 600/min por IP, e o IP que
 * ele enxerga é o de saída da função da Vercel: a Cloudflare na frente do
 * backend anexa ao X-Forwarded-For quem conectou nela. Todo visitante do site
 * dividia meia dúzia de baldes, e uma rajada de crawl de ~1 página fria/s (cada
 * /asset faz ~10 chamadas) virou 1.143 respostas 429 e 164 páginas 503. Com a
 * chave, o Laravel aceita o 1º IP do X-Forwarded-For como o visitante e dá um
 * balde a cada um (Backend: App\Support\FrontOrigin).
 *
 * Dois caminhos, porque o proxy do routeRules não passa pelo `$fetch`:
 *  1. Proxy /api/backend/** do browser: o hook 'request' roda ANTES do handler
 *     do routeRules, e o proxy repassa os headers do request. A Vercel
 *     sobrescreve o X-Forwarded-For do cliente (não aceita IP externo), então o
 *     1º IP é o visitante de verdade; aqui ele só é reduzido a um IP.
 *  2. SSR (`$fetch` direto no backendDirectBase, ou `/api/backend` via
 *     localFetch): o `$fetch` global ganha um embrulho que lê o request em curso
 *     (asyncContext do Nitro) e grava o visitante no X-Forwarded-For.
 *
 * Sem `NUXT_BACKEND_FRONT_KEY` a chave e o IP não são carimbados: é o
 * comportamento antigo. O marcador `x-redentia-proxy` na resposta do proxy
 * sai sempre — confirma na prévia qual build está no ar. Accept e
 * X-Requested-With não passam por aqui: o h3 descarta o Accept, então eles
 * vão em routeRules.proxy.headers (ver backend-proxy-json.ts).
 * A chave é server-only (fora de runtimeConfig.public) e só vai pra URLs do
 * backend, nunca pra outro host.
 */
const FRONT_KEY_HEADER = 'x-redentia-front-key'
const PROXY_PREFIX = '/api/backend/'

function requestIp(event: H3Event): string | undefined {
  return getRequestIP(event, { xForwardedFor: true })?.trim() || undefined
}

/** IP do visitante do request em curso; undefined fora de um request. */
function currentVisitorIp(): string | undefined {
  try {
    return requestIp(useEvent())
  } catch {
    return undefined
  }
}

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig()
  const key = String(config.backendFrontKey || '')

  const backendBase = `${String(config.backendDirectBase).replace(/\/+$/, '')}/`

  // 1. Proxy do browser (e o /api/backend que o SSR chama via localFetch).
  // O marcador sai mesmo sem a chave. O carimbo do IP/chave, não.
  nitroApp.hooks.hook('request', (event) => {
    if (!caminhoDoProxyBackend(event.path)) return
    setResponseHeader(event, MARCADOR_BUILD_PROXY, MARCADOR_BUILD_PROXY_VALOR)
    if (!key) return
    const headers = event.node.req.headers
    const ip = requestIp(event)
    if (ip) headers['x-forwarded-for'] = ip
    else delete headers['x-forwarded-for']
    headers[FRONT_KEY_HEADER] = key
  })

  if (!key) return

  // 2. SSR: embrulha o $fetch global (o Nitro o cria antes de rodar os plugins).
  const original = globalThis.$fetch as FetchDoServidor

  function stamp(request: NitroFetchRequest, options?: Opcoes): Opcoes | undefined {
    const url = typeof request === 'string' ? request : request instanceof Request ? request.url : String(request)
    const full = options?.baseURL && url.startsWith('/') ? `${options.baseURL.replace(/\/+$/, '')}${url}` : url
    if (!full.startsWith(backendBase) && !full.startsWith(PROXY_PREFIX)) return options

    const headers = new Headers(options?.headers)
    headers.set(FRONT_KEY_HEADER, key)
    const ip = currentVisitorIp()
    if (ip) headers.set('x-forwarded-for', ip)
    return { ...options, headers }
  }

  const wrapped = ((request: NitroFetchRequest, options?: Opcoes) =>
    original(request, stamp(request, options))) as FetchDoServidor
  wrapped.raw = ((request: NitroFetchRequest, options?: Opcoes) =>
    original.raw(request, stamp(request, options))) as FetchDoServidor['raw']
  wrapped.native = original.native
  wrapped.create = original.create
  globalThis.$fetch = wrapped
})
