/**
 * O estado da calculadora de juros compostos (10/12/2026), fora do componente
 * da conta para a página ler o mesmo resultado no servidor: a tabela ano a ano
 * e o texto que cita a conta saem no HTML já com os números do cenário.
 * A matemática é a de utils/juros-compostos.ts (função pura, com testes).
 *
 * Vocabulário do link (o mesmo de antes, mais os campos novos):
 *   ?initial=&monthly=&rate=&years=   (de sempre)
 *   &months=        prazo em meses (no lugar de years)
 *   &rateMonthly=1  taxa ao mês (padrão: ao ano; aceita também rateUnit=mes)
 *   &inflation=     inflação em % ao ano (padrão 3, a meta do CMN)
 *   &correct=1      corrige o aporte pela inflação uma vez por ano
 */
import {
  anualDeMensal, mensalDeAnual, simularJuros,
  type ResultadoJuros, type UnidadePrazo, type UnidadeTaxa,
} from '~/utils/juros-compostos'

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

const PRAZO_MAX_ANOS = 40
const PRAZO_MAX_MESES = PRAZO_MAX_ANOS * 12

const arred = (v: number, casas: number) => Number(v.toFixed(casas))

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

export function useJurosCompostos(semente?: MaybeRefOrGetter<SementeJuros | undefined>) {
  const estado = reactive<EstadoJurosCompostos>({ ...JUROS_PADRAO })

  function aplicar(s?: SementeJuros) {
    if (!s) return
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
  }
  aplicar(toValue(semente))
  watch(() => toValue(semente), (s) => aplicar(s), { deep: true })

  const resultado = computed<ResultadoJuros>(() => simularJuros(estado))

  /** troca a unidade da taxa levando o valor para a taxa equivalente */
  function trocarTaxa(u: UnidadeTaxa) {
    if (u === estado.unidadeTaxa) return
    estado.taxa = u === 'mes'
      ? arred(mensalDeAnual(estado.taxa) * 100, 2)
      : arred(anualDeMensal(estado.taxa) * 100, 2)
    estado.unidadeTaxa = u
  }
  /** troca a unidade do prazo mantendo o tempo (anos → meses é exato; meses → anos arredonda) */
  function trocarPrazo(u: UnidadePrazo) {
    if (u === estado.unidadePrazo) return
    estado.prazo = u === 'meses'
      ? Math.min(PRAZO_MAX_MESES, estado.prazo * 12)
      : Math.max(1, Math.min(PRAZO_MAX_ANOS, Math.round(estado.prazo / 12)))
    estado.unidadePrazo = u
  }
  /** reabre uma conta guardada (os mesmos nomes do link, todos números) */
  function aplicarParams(p: Record<string, number>) {
    aplicar({
      initial: p.initial, monthly: p.monthly, rate: p.rate,
      rateUnit: p.rateMonthly === 1 ? 'mes' : 'ano',
      years: p.years, months: p.months, inflation: p.inflation ?? INFLACAO_PADRAO,
      correct: p.correct === 1,
    })
  }
  function restaurar() {
    Object.assign(estado, JUROS_PADRAO)
  }

  /** os parâmetros do link, no vocabulário da query */
  const params = computed<Record<string, number>>(() => {
    const p: Record<string, number> = { initial: estado.inicial, monthly: estado.mensal, rate: estado.taxa }
    if (estado.unidadeTaxa === 'mes') p.rateMonthly = 1
    if (estado.unidadePrazo === 'meses') p.months = estado.prazo
    else p.years = estado.prazo
    if (estado.inflacao !== INFLACAO_PADRAO) p.inflation = estado.inflacao
    if (estado.corrigirAporte) p.correct = 1
    return p
  })

  return reactive({ estado, resultado, params, trocarTaxa, trocarPrazo, restaurar, aplicar, aplicarParams })
}

export type JurosCompostosConta = ReturnType<typeof useJurosCompostos>
