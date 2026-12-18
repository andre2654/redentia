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
          timeout: 4_000, retry: 0,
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

/**
 * Falha guardada por pouco tempo, só na memória do processo (revisão da leva
 * 2a, R1): com a API lenta, cada visita refazia até 100 pedidos e esperava o
 * prazo. Nos próximos FALHA_MS a mesma lista responde 503 na hora. Nunca guarda
 * o ranking incompleto como bom (o cache acima só aceita leitura completa).
 */
export const FALHA_MS = 30_000
const falhas = new Map<string, number>()

/** Os volumes só com a leitura completa; incompleta → 503 (a página fica no estado sem volume que já tem). */
export async function volumesDeTickers(tickers: string[]): Promise<Record<string, VolumeLido>> {
  const chave = [...tickers].sort().join(',')
  const ate = falhas.get(chave)
  if (ate != null && ate > Date.now()) throw createError({ statusCode: 503, statusMessage: 'Volumes incompletos' })
  const r = await emCache(tickers)
  if (!r?.completo) {
    if (falhas.size >= 200) falhas.clear()
    falhas.set(chave, Date.now() + FALHA_MS)
    throw createError({ statusCode: 503, statusMessage: 'Volumes incompletos' })
  }
  falhas.delete(chave)
  return r.volumes
}
