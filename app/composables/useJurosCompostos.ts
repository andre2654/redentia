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
import {
  INFLACAO_PADRAO, JUROS_PADRAO, PRAZO_MAX_ANOS, PRAZO_MAX_MESES, estadoComSemente,
  type EstadoJurosCompostos, type SementeJuros,
} from '~/utils/juros/semente'

export { INFLACAO_PADRAO, JUROS_PADRAO, sementeDaQuery } from '~/utils/juros/semente'
export type { EstadoJurosCompostos, SementeJuros } from '~/utils/juros/semente'

const arred = (v: number, casas: number) => Number(v.toFixed(casas))

export function useJurosCompostos(semente?: MaybeRefOrGetter<SementeJuros | undefined>) {
  const estado = reactive<EstadoJurosCompostos>({ ...JUROS_PADRAO })

  function aplicar(s?: SementeJuros) {
    if (s) Object.assign(estado, estadoComSemente(estado, s))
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
