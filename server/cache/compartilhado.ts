/**
 * Cache dos `defineCachedFunction` do SSR compartilhado entre as instâncias da Vercel
 * (auditoria #52, G6). DESLIGADO POR PADRÃO: o nuxt.config só monta este driver em
 * `nitro.storage.cache` com APORTOU_CACHE_COMPARTILHADO=1 no build do preset da Vercel.
 * Sem a variável, o build é o mesmo de antes (o `cache:` fica na memória de cada instância).
 *
 * Duas camadas: a memória da instância (L1, o mesmo comportamento de hoje para quem já está
 * quente) e o cache de runtime da Vercel (`getCache`, o mesmo que o sitemap usa) como L2,
 * para a instância nova não refazer todas as chamadas à API no 1º render.
 *
 * Nunca dado mais velho do que hoje: a instância nova só aceita do L2 a entrada que ainda
 * está dentro do prazo da própria função (`expires` que o Nitro grava na entrada); vencida,
 * é como se não houvesse (busca na hora, como hoje). Qualquer erro do L2 vira falta.
 * O unstorage já entrega e recebe o valor em texto (JSON), então o L2 guarda o mesmo texto.
 */
import { getCache } from '@vercel/functions'
import type { Driver } from 'unstorage'

export interface CacheRemoto {
  get: (key: string) => Promise<unknown | null>
  set: (key: string, value: unknown, options?: { ttl?: number, name?: string }) => Promise<void>
  delete: (key: string) => Promise<void>
}

export const NAMESPACE_CACHE_COMPARTILHADO = 'aportou-nitro-cache'

/** prazo restante (s) de uma entrada do defineCachedFunction; null = não é entrada com prazo */
export function prazoRestanteS(texto: unknown, agora = Date.now()): number | null {
  if (typeof texto !== 'string') return null
  try {
    const e = JSON.parse(texto) as { expires?: unknown, value?: unknown }
    if (typeof e?.expires !== 'number' || e.value === undefined) return null
    return Math.floor((e.expires - agora) / 1000)
  }
  catch { return null }
}

export function criarDriverCompartilhado(remoto: () => CacheRemoto | null, agora = () => Date.now()): Driver {
  const l1 = new Map<string, unknown>()
  const chave = (k: string) => `v1:${k}`
  async function lerRemoto(k: string): Promise<unknown | null> {
    const c = remoto()
    if (!c) return null
    try {
      const v = await c.get(chave(k))
      const prazo = prazoRestanteS(v, agora())
      if (prazo === null || prazo <= 0) return null // só a entrada dentro do prazo
      l1.set(k, v)
      return v
    }
    catch { return null }
  }
  return {
    name: 'aportou-cache-compartilhado',
    async hasItem(k) { return l1.has(k) || (await lerRemoto(k)) !== null },
    async getItem(k) { return l1.has(k) ? l1.get(k) : lerRemoto(k) },
    async setItem(k, v) {
      l1.set(k, v)
      const c = remoto()
      const prazo = prazoRestanteS(v, agora())
      if (!c || prazo === null || prazo <= 0) return
      try { await c.set(chave(k), v, { ttl: prazo, name: k }) }
      catch { /* o L2 é só atalho: a memória já tem */ }
    },
    async removeItem(k) {
      l1.delete(k)
      try { await remoto()?.delete(chave(k)) }
      catch { /* idem */ }
    },
    getKeys(base) { return [...l1.keys()].filter((k) => !base || k.startsWith(base)) },
    clear(base) { for (const k of [...l1.keys()]) if (!base || k.startsWith(base)) l1.delete(k) },
  }
}

let remotoDaVercel: CacheRemoto | null | undefined
function daVercel(): CacheRemoto | null {
  if (remotoDaVercel === undefined) {
    try { remotoDaVercel = process.env.VERCEL === '1' ? getCache({ namespace: NAMESPACE_CACHE_COMPARTILHADO }) : null }
    catch { remotoDaVercel = null }
  }
  return remotoDaVercel
}

export default function driverCompartilhado(): Driver {
  return criarDriverCompartilhado(daVercel)
}
