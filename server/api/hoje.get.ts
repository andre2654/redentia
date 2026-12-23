/**
 * A página do dia (/hoje) numa leitura só. Cada fonte cai sozinha: a que falha
 * some da página, e a resposta parcial não fica na borda.
 *
 * `swr: false` de propósito: com a guarda vencida, quem chega espera a leitura
 * nova em vez de receber a última, que num processo parado pode ser a de ontem.
 */
import type { BriefingApi } from '../../app/types/market.ts'
import { ibovDoSnapshot, type EntradaDaBolsa } from '../../app/utils/bolsaDoDia.ts'
import { agoraEmSP } from '../../app/utils/pregao.ts'
import { carregarFontesAgenda } from '../utils/agenda-dividendos.ts'
import { cacheDaPaginaDoDia } from '../utils/cache-da-pagina-do-dia.ts'
import { montarPaginaDoDia } from '../utils/pagina-do-dia.ts'

// A base vai na chave: dois servidores locais com APIs diferentes não se misturam.
const ler = defineCachedFunction(async (base: string, caminho: string): Promise<object> => {
  const r: unknown = await $fetch(caminho, { baseURL: base, headers: { Accept: 'application/json' }, timeout: 8_000, retry: 0 })
  // a API às vezes devolve 200 sem JSON: conta como falha, e falha não é guardada
  if (r == null || typeof r !== 'object') throw new Error(`resposta sem JSON em ${caminho}`)
  return r
}, { name: 'pagina-do-dia', maxAge: 60, swr: false })

export default defineEventHandler(async (event) => {
  const agora = new Date()
  const hoje = agoraEmSP(agora).iso
  const base = useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api'
  const [snapshot, texto, fontes] = await Promise.all([
    ler(base, '/market/snapshot?scope=ibov&parte=indice').catch(() => null),
    ler(base, '/briefing/today').catch(() => null),
    carregarFontesAgenda(hoje).catch(() => null),
  ])
  const pagina = montarPaginaDoDia({
    hoje,
    ibov: ibovDoSnapshot(snapshot as EntradaDaBolsa['snapshot']),
    briefing: texto ? (texto as { data?: BriefingApi | null }).data ?? null : undefined,
    fontes,
  })
  setHeader(event, 'cache-control', pagina.parcial ? 'no-store' : cacheDaPaginaDoDia(agora))
  return pagina
})
