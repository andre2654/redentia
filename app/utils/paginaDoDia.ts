/**
 * As frases da página do dia (/hoje): dos fatos que o servidor montou
 * (server/utils/pagina-do-dia.ts) e do relógio de São Paulo para o que se lê.
 *
 * Duas regras valem para todas:
 *  - o que falta some, e o que não se prova não se diz: "a bolsa abriu" só num
 *    ano com o calendário da B3, "fechou" só com um número de depois do
 *    fechamento, variação só com o dia do número certo;
 *  - o número diz de quando é. A leitura do Ibovespa atrasa (é comum a bolsa
 *    abrir e o número ainda ser o da véspera), e a frase muda junto.
 *
 * Sem Nuxt e sem a agenda de proventos (que é pesada e só o servidor usa).
 */
import { pontosTruncados, type BolsaDoDia } from './bolsaDoDia.ts'
import { MONTH_LONG_PT } from './format.ts'
import { ANOS_COM_CALENDARIO, FERIADOS_B3, agoraEmSP, estadoDoPregao, horaDoFechamento, proximoPregao, semPregao, type EstadoDoPregao } from './pregao.ts'
import { NOTA_DO_ATRASO } from './topo.ts'

/* ————— os fatos (o que /api/hoje devolve) ————— */

export interface TextoDoDia {
  /** o pregão de que o texto fala, 'YYYY-MM-DD' */
  data: string
  manchete: string
  partes: { rotulo: string; texto: string }[]
}

export interface PagadorDoDia {
  ticker: string
  nome: string
  /** 'R$ 0,1234' */
  valor: string
  /** 'JCP por ação', 'rendimento por cota' */
  detalhe: string
  href: string | null
  /** JCP: o imposto sai na fonte, e o valor do aviso é o de antes */
  antesDoImposto: boolean
}

export interface PaginaDoDia {
  /** o dia da leitura em São Paulo */
  hoje: string
  ibov: BolsaDoDia['ibov']
  texto: TextoDoDia | null
  pagamentos: {
    /** vazia: ninguém paga hoje. null: a lista não chegou inteira, e não dá para dizer */
    hoje: PagadorDoDia[] | null
    /** o próximo dia com pagamento, depois de hoje */
    proximaData: string | null
    /** quem paga no próximo pregão */
    depois: { data: string; pagadores: PagadorDoDia[] } | null
  }
  /** uma das leituras falhou: a resposta não fica guardada na borda */
  parcial?: boolean
}

/* ————— datas ————— */

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const
const diaDaSemana = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay()
const fimDeSemana = (iso: string) => diaDaSemana(iso) % 6 === 0
const temCalendario = (iso: string) => ANOS_COM_CALENDARIO.has(Number(iso.slice(0, 4)))
const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
/** 'na segunda', 'no sábado' */
const naSemana = (iso: string) => `${fimDeSemana(iso) ? 'no' : 'na'} ${DIAS[diaDaSemana(iso)]}`
/** '28 de dezembro', '1º de janeiro' */
function diaEMes(iso: string): string {
  const dia = Number(iso.slice(8, 10))
  return `${dia === 1 ? '1º' : dia} de ${MONTH_LONG_PT[Number(iso.slice(5, 7)) - 1]}`
}

/** 'na segunda, 28 de dezembro' */
export const quandoPorExtenso = (iso: string) => `${naSemana(iso)}, ${diaEMes(iso)}`

/** 'quarta-feira, 23 de dezembro de 2026', a data ao lado do título */
export function dataDaPagina(iso: string): string {
  return `${DIAS[diaDaSemana(iso)]}${fimDeSemana(iso) ? '' : '-feira'}, ${diaEMes(iso)} de ${iso.slice(0, 4)}`
}

/** 'Pregão de terça, 22/12', a data do texto do dia */
export function quandoFoiOTexto(data: string, hoje: string): string {
  return `Pregão de ${data === hoje ? 'hoje' : DIAS[diaDaSemana(data)]}, ${ddmm(data)}`
}

/**
 * O relógio das frases, preso ao dia da leitura. A aba que atravessa a
 * meia-noite continua falando do dia que está no título até a leitura nova
 * chegar, em vez de chamar de hoje o que é de ontem.
 */
export function relogioDaPagina(hoje: string, agoraMs: number): Date {
  const comeco = Date.parse(`${hoje}T00:00:00-03:00`)
  return new Date(Math.min(Math.max(agoraMs, comeco), comeco + 86_399_000))
}

/* ————— a bolsa hoje e amanhã ————— */

/** 'não tem pregão: véspera de Natal', 'é sábado e não tem pregão' */
function semPregaoPorque(iso: string): string {
  if (fimDeSemana(iso)) return `é ${DIAS[diaDaSemana(iso)]} e não tem pregão`
  // "Véspera de Natal" e "Último dia do ano" são descrições, não nomes: minúscula no meio da frase
  const feriado = FERIADOS_B3[iso]?.replace(/^(Véspera|Último)/, (m) => m.toLowerCase())
  return `não tem pregão${feriado ? `: ${feriado}` : ''}`
}

/** Aberta, fechada, antes da abertura ou sem pregão. null: dia útil de um ano sem o calendário da B3, que não prova pregão. */
export function estadoDaBolsaHoje(agora: Date): { estado: EstadoDoPregao; texto: string } | null {
  const { estado } = estadoDoPregao(agora)
  const { iso } = agoraEmSP(agora)
  if (estado === 'sem-pregao') return { estado, texto: `Hoje ${semPregaoPorque(iso)}` }
  if (!temCalendario(iso)) return null
  if (estado === 'antes') return { estado, texto: 'A bolsa abre hoje às 10h' }
  const fecha = `às ${horaDoFechamento(iso)}h`
  return { estado, texto: estado === 'aberta' ? `Bolsa aberta, fecha ${fecha}` : `A bolsa fechou ${fecha}` }
}

/** O que vai embaixo do título "Amanhã": se abre e, se não abre, quando volta. null quando o calendário da B3 não chega lá. */
export function amanhaNaBolsa(hoje: string): string | null {
  const d = new Date(`${hoje}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  const amanha = d.toISOString().slice(0, 10)
  const proximo = proximoPregao(hoje)
  if (proximo === amanha) return `A bolsa abre ${quandoPorExtenso(amanha)}, às 10h.`
  if (!semPregao(amanha)) return null
  const motivo = semPregaoPorque(amanha)
  return `${motivo[0]!.toUpperCase()}${motivo.slice(1)}.${proximo ? ` A bolsa volta ${quandoPorExtenso(proximo)}, às 10h.` : ''}`
}

/** Quando sai o texto seguinte: na noite de hoje ou, sem pregão hoje (ou com o texto de hoje já na tela), na do próximo pregão. */
export function quandoSaiOTexto(hoje: string, texto: TextoDoDia | null): string {
  const proximo = semPregao(hoje) || texto?.data === hoje ? proximoPregao(hoje) : null
  return `O texto novo sai ${proximo ? `${naSemana(proximo)} ` : ''}à noite, depois do fechamento.`
}

/* ————— o Ibovespa ————— */

export interface FraseDoIbovespa {
  antes: string
  /** '0,86%', à parte porque leva a cor; vazia quando a frase não tem variação */
  variacao: string
  depois: string
  sentido: 'alta' | 'queda' | null
  nota: string | null
}

const UMA_HORA = 3_600_000
/** Do fim do pregão até o número oficial chegar à fonte (o leilão, mais o atraso dela). Antes disso, "fechou" seria chute. */
const MINUTOS_ATE_O_FECHAMENTO = 40
const horaMinuto = (t: { hora: number; minuto: number }) => `${t.hora}h${t.minuto ? String(t.minuto).padStart(2, '0') : ''}`

/**
 * Os pontos como o resto do site escreve (sem arredondar), a não ser que o
 * texto do dia, logo abaixo, tenha arredondado o mesmo fechamento: aí vale o
 * dele, para a tela não mostrar dois números para a mesma coisa.
 */
function pontosDaPagina(ib: NonNullable<BolsaDoDia['ibov']>, texto: TextoDoDia | null): string {
  const arredondado = pontosTruncados(Math.round(ib.pontos))
  const noTexto = texto?.data === ib.data && [texto.manchete, ...texto.partes.map((x) => x.texto)].some((t) => t.includes(arredondado))
  return noTexto ? arredondado : pontosTruncados(ib.pontos)
}

/** O Ibovespa numa frase, com a hora ou o dia do dado. null quando não há número. */
export function fraseDoIbovespa(p: Pick<PaginaDoDia, 'ibov' | 'texto'>, agora: Date): FraseDoIbovespa | null {
  const ib = p.ibov
  if (!ib) return null
  const pontos = pontosDaPagina(ib, p.texto)
  const sp = agoraEmSP(agora)
  const deHoje = ib.data === sp.iso
  // a hora só vale quando é do próprio dia do número (de manhã, o número de ontem vem carimbado hoje)
  const lidoEm = ib.asOf && !Number.isNaN(Date.parse(ib.asOf)) ? agoraEmSP(new Date(ib.asOf)) : null
  const hora = lidoEm?.iso === ib.data ? lidoEm : null

  // o dia do número não se prova (sem pregão, no futuro, fora do calendário ou de hoje antes de abrir): fica só o nível
  if (ib.data > sp.iso || semPregao(ib.data) || !temCalendario(ib.data) || (deHoje && (sp.hora < 10 || (hora && hora.hora < 10)))) {
    return { antes: `O último número do Ibovespa é de ${pontos} pontos.`, variacao: '', depois: '', sentido: null, nota: null }
  }

  const estado = estadoDaBolsaHoje(agora)?.estado
  const fechou = hora ? hora.hora * 60 + hora.minuto >= horaDoFechamento(ib.data) * 60 + MINUTOS_ATE_O_FECHAMENTO : !deHoje
  const aoVivo = deHoje && estado === 'aberta' && !(hora && agora.getTime() - Date.parse(ib.asOf!) > UMA_HORA)
  const sentido = Math.abs(ib.pct) < 0.005 ? null : ib.pct > 0 ? 'alta' : 'queda'
  // espaço fixo: a data, a hora e os pontos não se partem na quebra de linha
  const dia = deHoje ? 'hoje' : `${naSemana(ib.data)},\u00a0${ddmm(ib.data)}`
  const quando = fechou || !hora ? dia : `às\u00a0${horaMinuto(hora)}${deHoje ? '' : ` de ${dia.slice(3)}`}`

  let verbo: string
  if (fechou) verbo = sentido ? `fechou em ${sentido} de` : 'fechou estável'
  else if (!sentido) verbo = aoVivo ? 'está estável' : 'estava estável'
  else if (aoVivo) verbo = sentido === 'alta' ? 'sobe' : 'cai'
  else verbo = sentido === 'alta' ? 'subia' : 'caía'

  let nota: string | null = null
  if (deHoje && estado === 'aberta') nota = NOTA_DO_ATRASO
  else if (deHoje && fechou && hora) nota = `Dado das ${horaMinuto(hora)}.`
  else if (deHoje && hora) nota = 'O número do fechamento ainda não chegou.'
  else if (estado === 'aberta' || estado === 'fechada') nota = 'O número de hoje ainda não chegou.'

  const fim = ` ${quando}, aos\u00a0${pontos}\u00a0pontos.`
  return sentido
    ? { antes: `O Ibovespa ${verbo} `, variacao: `${Math.abs(ib.pct).toFixed(2).replace('.', ',')}%`, depois: fim, sentido, nota }
    : { antes: `O Ibovespa ${verbo}${fim}`, variacao: '', depois: '', sentido, nota }
}
