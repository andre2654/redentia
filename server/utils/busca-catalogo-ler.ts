/**
 * Lê do backend (com a chave e o IP do visitante, pelo `$fetch` embrulhado em
 * plugins/backend-front-key.ts) e devolve a projeção com o `cache-control` que
 * o backend mandou. Falha: o mesmo status do backend (ou 502 sem resposta) e
 * no-store, sem corpo inventado.
 */
import type { H3Event } from 'h3'

export async function lerDoBackendParaBusca(event: H3Event, caminho: string, projetar: (corpo: unknown) => unknown) {
  const base = String(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api').replace(/\/+$/, '')
  try {
    const r = await $fetch.raw(`${base}${caminho}`, { headers: { Accept: 'application/json' }, timeout: 12_000, retry: 0 })
    const cc = r.headers.get('cache-control')
    if (cc) setResponseHeader(event, 'cache-control', cc)
    return projetar(r._data)
  } catch (e) {
    const status = (e as { statusCode?: number; status?: number })?.statusCode ?? (e as { status?: number })?.status ?? 502
    setResponseHeader(event, 'cache-control', 'no-store')
    throw createError({ statusCode: status >= 400 ? status : 502, statusMessage: 'Catálogo indisponível' })
  }
}
