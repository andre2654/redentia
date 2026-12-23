/**
 * O estado de uma conta de juros compostos lido do endereço, sem Vue: a página, a tabela e o
 * cartão do link (server/routes/cartao) leem a mesma query do mesmo jeito. O vocabulário do link
 * está descrito em composables/useJurosCompostos.ts.
 */
import type { UnidadePrazo, UnidadeTaxa } from '../juros-compostos.ts'

export interface SementeJuros {
  initial?: number
  monthly?: number
  rate?: number
  rateUnit?: UnidadeTaxa
  years?: number
  months?: number
  inflation?: number
  correct?: boolean
}

export interface EstadoJurosCompostos {
  inicial: number
  mensal: number
  taxa: number
  unidadeTaxa: UnidadeTaxa
  prazo: number
  unidadePrazo: UnidadePrazo
  inflacao: number
  corrigirAporte: boolean
}

/** A inflação padrão: a meta contínua de 3% ao ano do Conselho Monetário Nacional. */
export const INFLACAO_PADRAO = 3

export const JUROS_PADRAO: Readonly<EstadoJurosCompostos> = Object.freeze({
  inicial: 1000,
  mensal: 500,
  taxa: 11,
  unidadeTaxa: 'ano',
  prazo: 20,
  unidadePrazo: 'anos',
  inflacao: INFLACAO_PADRAO,
  corrigirAporte: false,
})

export const PRAZO_MAX_ANOS = 40
export const PRAZO_MAX_MESES = PRAZO_MAX_ANOS * 12

/** Lê a query (?initial=&monthly=…) no vocabulário da semente. */
export function sementeDaQuery(q: Record<string, unknown>): SementeJuros | undefined {
  const num = (v: unknown): number | undefined => {
    const raw = Array.isArray(v) ? v[0] : v
    if (typeof raw !== 'string' || raw.trim() === '') return undefined
    const n = Number(raw.replace(',', '.'))
    return Number.isFinite(n) ? n : undefined
  }
  const txt = (v: unknown) => (Array.isArray(v) ? v[0] : v)
  const s: SementeJuros = {
    initial: num(q.initial),
    monthly: num(q.monthly),
    rate: num(q.rate),
    years: num(q.years),
    months: num(q.months),
    inflation: num(q.inflation),
  }
  const unidade = txt(q.rateUnit)
  if (unidade === 'mes' || unidade === 'ano') s.rateUnit = unidade
  const mensalQ = txt(q.rateMonthly)
  if (mensalQ === '1') s.rateUnit = 'mes'
  else if (mensalQ === '0') s.rateUnit = 'ano'
  const corr = txt(q.correct)
  if (corr === '1' || corr === 'true') s.correct = true
  return Object.values(s).some((v) => v !== undefined) ? s : undefined
}

/** O estado depois de aplicar a semente, com os limites da calculadora. Não mexe no estado que recebe. */
export function estadoComSemente(atual: Readonly<EstadoJurosCompostos>, s?: SementeJuros): EstadoJurosCompostos {
  const estado = { ...atual }
  if (!s) return estado
  if (Number.isFinite(s.initial)) estado.inicial = Math.max(0, s.initial!)
  if (Number.isFinite(s.monthly)) estado.mensal = Math.max(0, s.monthly!)
  // taxa sem unidade é ao ano (o link de sempre)
  if (Number.isFinite(s.rate)) {
    estado.unidadeTaxa = s.rateUnit ?? 'ano'
    estado.taxa = Math.max(0, s.rate!)
  }
  if (Number.isFinite(s.months) && !Number.isFinite(s.years)) {
    estado.unidadePrazo = 'meses'
    estado.prazo = Math.max(1, Math.min(PRAZO_MAX_MESES, Math.round(s.months!)))
  }
  else if (Number.isFinite(s.years)) {
    estado.unidadePrazo = 'anos'
    estado.prazo = Math.max(1, Math.min(PRAZO_MAX_ANOS, Math.round(s.years!)))
  }
  if (Number.isFinite(s.inflation)) estado.inflacao = Math.max(0, s.inflation!)
  if (s.correct !== undefined) estado.corrigirAporte = s.correct
  return estado
}
