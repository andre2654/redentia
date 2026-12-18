/**
 * Leitura da agenda no servidor Nuxt. A conta mora em app/utils/agendaDividendos.ts
 * (testável sem Nitro). Aqui só entra o GET nos dois feeds da mesma base de
 * /dividendos/{TICKER}: /dividends/recent e /dividends/upcoming.
 */
import { spISODate } from '../../app/utils/format.ts'
import {
  fontesDaAgenda,
  httpDaAgenda,
  paginaDoMes,
  parseMesAgenda,
  statusDoMes,
  type FontesAgenda,
  type PaginaMes,
  type StatusMes,
} from '../../app/utils/agendaDividendos.ts'

function base(): string {
  return String(useRuntimeConfig().backendDirectBase || 'https://redentia-api.saraivada.com/api').replace(/\/+$/, '')
}

async function getJson(path: string): Promise<unknown> {
  return await $fetch(`${base()}${path}`, {
    timeout: 15_000, retry: 0,
    headers: { accept: 'application/json' },
  })
}

export function carregarFontesAgenda(hoje = spISODate()): Promise<FontesAgenda> {
  return fontesDaAgenda(getJson, hoje)
}

// O modelo da página do mês (auditoria #72: a agenda do mês era a página mais
// cara de CPU no SSR) é função pura das fontes (lidas uma vez por dia de pregão
// e guardadas 10 min no processo, fontesDaAgenda) e do mês: guardado por
// objeto de fontes e mês, ele é refeito a cada leitura nova e nunca sobrevive
// às fontes que o geraram. Mesmo objeto = mesmo JSON = mesmo HTML.
const modelos = new WeakMap<FontesAgenda, Map<string, PaginaMes | null>>()
export function paginaDoMesGuardada(fontes: FontesAgenda, alvo: NonNullable<ReturnType<typeof parseMesAgenda>>): PaginaMes | null {
  let porMes = modelos.get(fontes)
  if (!porMes) { porMes = new Map(); modelos.set(fontes, porMes) }
  if (!porMes.has(alvo.slug)) porMes.set(alvo.slug, paginaDoMes(fontes, alvo))
  return porMes.get(alvo.slug) ?? null
}

export async function responderMes(slug: string): Promise<{ status: StatusMes | 'invalido', pagina: PaginaMes | null }> {
  const alvo = parseMesAgenda(slug)
  if (!alvo) return { status: 'invalido', pagina: null }
  const fontes = await carregarFontesAgenda()
  const status = statusDoMes(alvo, fontes)
  if (status !== 'ok') return { status, pagina: null }
  return { status, pagina: paginaDoMesGuardada(fontes, alvo) }
}

export function statusHttpAgenda(status: StatusMes | 'invalido'): number {
  return httpDaAgenda(status)
}
