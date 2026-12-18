import type { EntradaDaBolsa } from '../../app/utils/bolsaDoDia'
import { ibovDoSnapshot } from '../../app/utils/bolsaDoDia'

// Sem repassar cabeçalhos da sessão. Só o índice da mesma fonte da HomeBolsa.
const ler = defineCachedFunction(async (base: string) => {
  const snapshot = await $fetch<EntradaDaBolsa['snapshot']>('/market/snapshot?scope=ibov&parte=indice', {
    baseURL: base, headers: { Accept: 'application/json' }, timeout: 3000, retry: 0,
  })
  return ibovDoSnapshot(snapshot)
}, { name: 'ibov-do-dia', maxAge: 120, swr: true, validate: e => !!e.value })

export default defineEventHandler(async (event) => {
  const ibov = await ler(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api').catch(() => null)
  setHeader(event, 'Cache-Control', ibov ? 'public, max-age=0, s-maxage=120, stale-while-revalidate=600' : 'no-store')
  return { ibov }
})
