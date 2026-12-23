/**
 * A página do dia (/hoje) numa leitura só. Cada fonte cai sozinha: a que falha
 * some da página, e a resposta parcial não fica na borda.
 *
 * O Ibovespa tem duas fontes. A série da B3 vem na frente, porque cada ponto traz
 * o seu minuto. A API guarda a leitura dela por até uma hora: só entra quando a
 * série não veio ou ficou para trás, e a falta de uma das duas não é falha.
 *
 * `swr: false` de propósito: com a guarda vencida, quem chega espera a leitura
 * nova em vez de receber a última, que num processo parado pode ser a de ontem.
 */
import type { BriefingApi } from '../../app/types/market.ts'
import { ibovDoSnapshot, type EntradaDaBolsa, type SerieDaB3 } from '../../app/utils/bolsaDoDia.ts'
import { ibovMaisNovo } from '../../app/utils/paginaDoDia.ts'
import { agoraEmSP } from '../../app/utils/pregao.ts'
import { carregarFontesAgenda } from '../utils/agenda-dividendos.ts'
import { lerDaB3 } from '../utils/bolsa-do-dia.ts'
import { cacheDaPaginaDoDia } from '../utils/cache-da-pagina-do-dia.ts'
import { ibovDaB3, montarPaginaDoDia } from '../utils/pagina-do-dia.ts'

// A base vai na chave: dois servidores locais com APIs diferentes não se misturam.
const ler = defineCachedFunction(async (base: string, caminho: string): Promise<object> => {
  const r: unknown = await $fetch(caminho, { baseURL: base, headers: { Accept: 'application/json' }, timeout: 8_000, retry: 0 })
  // a API às vezes devolve 200 sem JSON: conta como falha, e falha não é guardada
  if (r == null || typeof r !== 'object') throw new Error(`resposta sem JSON em ${caminho}`)
  return r
}, { name: 'pagina-do-dia', maxAge: 60, swr: false })

// Guarda só o último ponto. O prazo é menor que o da API: sem a B3 a página tem o que mostrar, e não vale esperar.
const ibovNaB3 = defineCachedFunction(
  async () => ibovDaB3(await lerDaB3('IBOV', { timeout: 4_000 }) as SerieDaB3, new Date()),
  { name: 'pagina-do-dia-b3', maxAge: 60, swr: false, getKey: () => 'ibov', validate: (e) => !!e.value },
)

export default defineEventHandler(async (event) => {
  const agora = new Date()
  const hoje = agoraEmSP(agora).iso
  const base = useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api'
  const [naB3, snapshot, texto, fontes] = await Promise.all([
    ibovNaB3().catch(() => null),
    ler(base, '/market/snapshot?scope=ibov&parte=indice').catch(() => null),
    ler(base, '/briefing/today').catch(() => null),
    carregarFontesAgenda(hoje).catch(() => null),
  ])
  const naApi = ibovDoSnapshot(snapshot as EntradaDaBolsa['snapshot'])
  const pagina = montarPaginaDoDia({
    hoje,
    ibov: ibovMaisNovo(naB3, naApi && { ...naApi, fonte: 'api' }, agora),
    briefing: texto ? (texto as { data?: BriefingApi | null }).data ?? null : undefined,
    fontes,
  })
  setHeader(event, 'cache-control', pagina.parcial ? 'no-store' : cacheDaPaginaDoDia(agora))
  return pagina
})
