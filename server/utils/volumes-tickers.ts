/**
 * Volume financeiro do pregão, ticker a ticker. A lista dos rankings não
 * traz volume. A leitura fica 15 min em cache: a página de FIIs não refaz
 * dezenas de pedidos a cada visita. O prazo da leva é curto de propósito.
 */
import { lerVolumeTicker, type VolumeLido } from '../../app/utils/rankingsRecorte.ts'

const PRAZO_MS = 5_000
const PARALELO = 8

function base(): string {
  return String(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api').replace(/\/+$/, '')
}

/**
 * `completo`: todo candidato respondeu (com volume ou sem) dentro do prazo. Sem
 * isso o ranking de liquidez sairia com a ordem errada (um FII grande sem volume
 * cai da lista): não é guardado nem publicado (auditoria 17/12/2026, #35).
 */
export interface LeituraDeVolumes { volumes: Record<string, VolumeLido>; completo: boolean }

export async function lerLeva(tickers: string[]): Promise<LeituraDeVolumes> {
  const lista = [...new Set(tickers.map((t) => t.toUpperCase()).filter((t) => /^[A-Z][A-Z0-9]{3}11$/.test(t)))].slice(0, 100)
  const out: Record<string, VolumeLido> = {}
  if (!lista.length) return { volumes: out, completo: true }
  let respondidos = 0
  const url = base()
  let cursor = 0
  const fim = Date.now() + PRAZO_MS
  async function um() {
    while (cursor < lista.length && Date.now() < fim) {
      const ticker = lista[cursor++]!
      try {
        const res = await $fetch<unknown>(`${url}/tickers/${ticker}`, {
          timeout: 4_000,
          headers: { accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' },
        })
        const lido = lerVolumeTicker(res)
        if (lido?.priceDate) out[ticker] = lido
        respondidos++
      } catch (e) {
        // 404 é veredito (o papel não tem cotação); rede, prazo e 5xx deixam a leitura incompleta
        if ((e as { statusCode?: number })?.statusCode === 404) respondidos++
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALELO, lista.length) }, () => um()))
  return { volumes: out, completo: respondidos === lista.length }
}

const emCache = defineCachedFunction(lerLeva, {
  // versão nova do valor guardado ({ volumes, completo }): não lê o formato antigo
  name: 'volumes-fiis-v2',
  maxAge: 900,
  swr: true,
  getKey: (tickers: string[]) => [...tickers].sort().join(','),
  validate: (entry) => entry.value?.completo === true,
})

/** Os volumes só com a leitura completa; incompleta → 503 (a página fica no estado sem volume que já tem). */
export async function volumesDeTickers(tickers: string[]): Promise<Record<string, VolumeLido>> {
  const r = await emCache(tickers)
  if (!r?.completo) throw createError({ statusCode: 503, statusMessage: 'Volumes incompletos' })
  return r.volumes
}
