import { registrarChamada, serverTimingDaApi } from '../utils/tempo-da-api.ts'

// Mede até o início da resposta SSR, sem serializar caminho, credenciais ou conteúdo.
// Auditoria #48: soma ao Server-Timing o tempo das chamadas à API deste SSR
// (`api` = soma, com a quantidade em `desc`; `api_max` = a mais lenta).
export default defineNitroPlugin((app) => {
  const base = `${String(useRuntimeConfig().backendDirectBase || '').replace(/\/+$/, '')}/`
  const original = globalThis.$fetch
  const daApi = (request: unknown, options?: { baseURL?: string }) => {
    const url = typeof request === 'string' ? request : request instanceof Request ? request.url : String(request)
    const full = options?.baseURL && url.startsWith('/') ? `${options.baseURL.replace(/\/+$/, '')}${url}` : url
    return (base !== '/' && full.startsWith(base)) || full.startsWith('/api/backend/')
  }
  function medir<T>(request: unknown, options: unknown, chamar: () => Promise<T>): Promise<T> {
    if (!daApi(request, options as { baseURL?: string })) return chamar()
    let contexto: Record<string, unknown> | undefined
    try { contexto = useEvent().context } catch { return chamar() }
    const t0 = performance.now()
    return chamar().finally(() => registrarChamada(contexto!, performance.now() - t0))
  }
  const embrulhado = ((request: Parameters<typeof original>[0], options?: Parameters<typeof original>[1]) =>
    medir(request, options, () => original(request, options))) as typeof globalThis.$fetch
  embrulhado.raw = ((request: Parameters<typeof original.raw>[0], options?: Parameters<typeof original.raw>[1]) =>
    medir(request, options, () => original.raw(request, options))) as typeof original.raw
  Object.assign(embrulhado, { native: (original as unknown as { native: unknown }).native, create: original.create })
  globalThis.$fetch = embrulhado

  app.hooks.hook('request', (event) => { event.context.inicioSSR = performance.now() })
  app.hooks.hook('beforeResponse', (event) => {
    const inicio = event.context.inicioSSR
    if (typeof inicio !== 'number' || event.node.res.headersSent) return
    appendResponseHeader(event, 'Server-Timing', 'nuxt;dur=' + (performance.now() - inicio).toFixed(1))
    for (const v of serverTimingDaApi(event.context.tempoDaApi as never)) appendResponseHeader(event, 'Server-Timing', v)
  })
})
