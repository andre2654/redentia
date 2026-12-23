/**
 * /estudos/imposto-sobre-dividendos-2026: quem pagou o imposto novo sobre
 * dividendos em 2026, empresa por empresa, no Ibovespa.
 *
 * DE ONDE VEM CADA LINHA
 *   Proventos: GetListedSupplementCompany da B3 (a lista oficial, que separa
 *   DIVIDENDO de JRS CAP PROPRIO e traz a data de aprovação), baixada em
 *   23/12/2026 para as 74 empresas do índice. Entra dividendo aprovado depois
 *   de 31/01/2026 e pago em 2026, somado por papel e por mês de pagamento.
 *   Fica aqui o mês mais pesado de cada empresa. Preço: fechamento de
 *   22/12/2026.
 *
 * PARCELAS: quando a empresa paga em parcelas, a lista da B3 pode trazer só o
 * total, com a data da última (foi o caso da CPFE3 em 2026). O limite é por
 * mês, então confira cada linha numa segunda fonte de pagamentos.
 *
 * COMO ATUALIZAR: refaça a conta com a lista da B3 do dia, confira as parcelas
 * e troque DADO_EM, PRECO_EM, as linhas e a contagem das empresas. Não edite um
 * número à mão.
 */
import type { NuFaqItem } from '~/types/market'

export const ESTUDO_PATH = '/estudos/imposto-sobre-dividendos-2026'
export const ESTUDO_TITLE = 'Quem pagou o imposto sobre dividendos em 2026'
export const ESTUDO_DESCRIPTION = 'No Ibovespa, só passou do limite de R$ 50 mil quem tinha, na mediana, R$ 3,7 milhões numa única ação. A conta, empresa por empresa, com dados da B3.'
export const ESTUDO_H1 = 'Quem pagou o imposto novo sobre dividendos.'
export const ESTUDO_LEAD = 'Desde janeiro de 2026, a lei retém 10% quando a mesma empresa paga mais de R$ 50 mil em dividendos no mês à mesma pessoa. No Ibovespa, isso só alcançou quem tinha de centenas de milhares a milhões de reais numa única ação.'
export const ESTUDO_PUBLICADO = '2026-12-14'
/** o dia da leitura da lista da B3 */
export const DADO_EM = '2026-12-23'
/** o pregão do preço de fechamento */
export const PRECO_EM = '2026-12-22'
/** o dia em que o andamento da ação no STF foi lido */
export const ADI_LIDA_EM = '2026-12-14'
export const LIMITE_MENSAL = 50_000
export const AVISO_ESTUDO = 'Conteúdo educativo. Não é consultoria tributária e não é recomendação de compra ou venda.'

export const URL_LEI_15270 = 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm'
export const URL_STF_ADI_7912 = 'https://portal.stf.jus.br/processos/detalhe.asp?incidente=7466925'

/** As 74 empresas do Ibovespa em 2026, pela lista de proventos da B3. */
export const EMPRESAS = {
  total: 74,
  /** pagaram dividendo aprovado depois de 31/01/2026 (uma delas com data de pagamento a definir) */
  comDividendoSujeito: 32,
  /** pagaram só JCP ou dividendo aprovado dentro do prazo */
  soJcpOuIsento: 27,
  semProvento: 15,
  /** aprovaram dividendo entre 26/11/2025 e 31/01/2026 */
  aprovaramNoPrazo: 24,
} as const

export interface LinhaEstudo {
  ticker: string
  empresa: string
  /** mês do pagamento, 'AAAA-MM' */
  mes: string
  /** pagamento com data marcada depois de DADO_EM */
  agendado: boolean
  /** dividendos do mês, por ação, em reais */
  dividendo: number
  /** fechamento de PRECO_EM */
  preco: number
}

/** O mês mais pesado de cada empresa, da menor posição para a maior. */
export const LINHAS_ESTUDO: readonly LinhaEstudo[] = [
  { ticker: 'YDUQ3', empresa: 'Yduqs', mes: '2026-12', agendado: true, dividendo: 0.746115, preco: 10.03 },
  { ticker: 'BBSE3', empresa: 'BB Seguridade', mes: '2026-09', agendado: false, dividendo: 1.983285, preco: 35.82 },
  { ticker: 'POMO4', empresa: 'Marcopolo', mes: '2026-09', agendado: false, dividendo: 0.130000, preco: 3.08 },
  { ticker: 'PETR4', empresa: 'Petrobras', mes: '2026-12', agendado: false, dividendo: 1.681926, preco: 40.80 },
  { ticker: 'TEND3', empresa: 'Tenda', mes: '2026-12', agendado: true, dividendo: 0.636329, preco: 15.72 },
  { ticker: 'UGPA3', empresa: 'Ultrapar', mes: '2026-12', agendado: false, dividendo: 1.000000, preco: 32.28 },
  { ticker: 'CPFE3', empresa: 'CPFL Energia', mes: '2026-11', agendado: false, dividendo: 1.128223, preco: 41.76 },
  { ticker: 'CURY3', empresa: 'Cury', mes: '2026-11', agendado: false, dividendo: 0.649250, preco: 26.45 },
  { ticker: 'TAEE11', empresa: 'Taesa', mes: '2026-05', agendado: false, dividendo: 0.908860, preco: 38.87 },
  { ticker: 'PSSA3', empresa: 'Porto Seguro', mes: '2026-11', agendado: false, dividendo: 0.886101, preco: 40.07 },
  { ticker: 'CXSE3', empresa: 'Caixa Seguridade', mes: '2026-11', agendado: false, dividendo: 0.350000, preco: 18.62 },
  { ticker: 'EGIE3', empresa: 'Engie Brasil', mes: '2026-05', agendado: false, dividendo: 0.488290, preco: 25.99 },
  { ticker: 'ISAE4', empresa: 'Isa Energia', mes: '2026-04', agendado: false, dividendo: 0.423933, preco: 25.94 },
  { ticker: 'GOAU4', empresa: 'Metalúrgica Gerdau', mes: '2026-12', agendado: false, dividendo: 0.160000, preco: 11.01 },
  { ticker: 'GGBR4', empresa: 'Gerdau', mes: '2026-12', agendado: false, dividendo: 0.340000, preco: 24.55 },
  { ticker: 'BRAP4', empresa: 'Bradespar', mes: '2026-11', agendado: false, dividendo: 0.199710, preco: 14.82 },
  { ticker: 'ABEV3', empresa: 'Ambev', mes: '2026-12', agendado: true, dividendo: 0.188100, preco: 14.89 },
  { ticker: 'BRAV3', empresa: 'Brava Energia', mes: '2026-04', agendado: false, dividendo: 0.123602, preco: 10.94 },
  { ticker: 'ALOS3', empresa: 'Allos', mes: '2026-08', agendado: false, dividendo: 0.291941, preco: 26.98 },
  { ticker: 'CMIG4', empresa: 'Cemig', mes: '2026-06', agendado: false, dividendo: 0.118178, preco: 11.04 },
  { ticker: 'ENGI11', empresa: 'Energisa', mes: '2026-08', agendado: false, dividendo: 0.500000, preco: 49.68 },
  { ticker: 'MGLU3', empresa: 'Magazine Luiza', mes: '2026-05', agendado: false, dividendo: 0.081300, preco: 8.68 },
  { ticker: 'VALE3', empresa: 'Vale', mes: '2026-09', agendado: false, dividendo: 0.462016, preco: 54.94 },
  { ticker: 'BEEF3', empresa: 'Minerva', mes: '2026-05', agendado: false, dividendo: 0.031147, preco: 3.75 },
  { ticker: 'COGN3', empresa: 'Cogna', mes: '2026-05', agendado: false, dividendo: 0.014297, preco: 1.73 },
  { ticker: 'RAIL3', empresa: 'Rumo', mes: '2026-11', agendado: false, dividendo: 0.108402, preco: 15.68 },
  { ticker: 'MOTV3', empresa: 'Motiva', mes: '2026-04', agendado: false, dividendo: 0.061704, preco: 15.52 },
  { ticker: 'RADL3', empresa: 'RD Saúde', mes: '2026-12', agendado: false, dividendo: 0.027223, preco: 16.25 },
  { ticker: 'EMBJ3', empresa: 'Embraer', mes: '2026-05', agendado: false, dividendo: 0.010741, preco: 111.65 },
  { ticker: 'SUZB3', empresa: 'Suzano', mes: '2026-12', agendado: false, dividendo: 0.004552, preco: 47.67 },
  { ticker: 'CSMG3', empresa: 'Copasa', mes: '2026-06', agendado: false, dividendo: 0.001815, preco: 60.45 },
]

/** a primeira quantidade inteira que passa do limite: R$ 50 mil exatos ainda não passam */
export const acoesParaOLimite = (l: LinhaEstudo) => Math.floor(LIMITE_MENSAL / l.dividendo) + 1
export const posicaoParaOLimite = (l: LinhaEstudo) => acoesParaOLimite(l) * l.preco

export function medianaDaPosicao(linhas: readonly LinhaEstudo[] = LINHAS_ESTUDO): number {
  const v = linhas.map(posicaoParaOLimite).sort((a, b) => a - b)
  const meio = Math.floor(v.length / 2)
  return v.length % 2 ? v[meio]! : (v[meio - 1]! + v[meio]!) / 2
}
export const abaixoDe = (teto: number, linhas: readonly LinhaEstudo[] = LINHAS_ESTUDO) =>
  linhas.filter((l) => posicaoParaOLimite(l) < teto).length

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const mesPorExtenso = (mes: string) => MESES[Number(mes.slice(5, 7)) - 1] ?? mes

const nf = (n: number, casas = 0) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n)
export const reais = (n: number, casas = 0) => `R$ ${nf(n, casas)}`
/** "R$ 3,7 milhões", "R$ 672 mil" */
export function reaisCurto(n: number): string {
  if (n >= 1e6) {
    const arredondado = Math.round(n / 1e5) / 10
    // abaixo de 2, o português pede o singular: "1,2 milhão"
    return `R$ ${nf(arredondado, 1).replace(/,0$/, '')} ${arredondado < 2 ? 'milhão' : 'milhões'}`
  }
  return `R$ ${nf(n / 1e3)} mil`
}

export const COLUNAS_ESTUDO = ['Empresa', 'Mês de 2026', 'Dividendo por ação', 'Ações para passar do limite', 'Valor da posição']
export function linhasDaTabela(linhas: readonly LinhaEstudo[] = LINHAS_ESTUDO): string[][] {
  return linhas.map((l) => [
    `${l.empresa} (${l.ticker})`,
    `${mesPorExtenso(l.mes)}${l.agendado ? ', agendado' : ''}`,
    reais(l.dividendo, 6),
    nf(acoesParaOLimite(l)),
    reais(posicaoParaOLimite(l)),
  ])
}

export const ESTUDO_FAQ: NuFaqItem[] = [
  {
    q: 'O imposto vale para qualquer dividendo?',
    a: 'Não. A retenção de 10% só acontece quando a mesma empresa paga mais de R$ 50 mil no mesmo mês à mesma pessoa física residente no Brasil. Abaixo disso, nada é retido por essa regra.',
  },
  {
    q: 'O limite soma todas as minhas ações?',
    a: 'Não. A conta é por empresa pagadora e por mês. Dividendos de empresas diferentes não se somam para o limite. Já as classes da mesma empresa se somam: quem tem ação ordinária e preferencial da mesma companhia junta as duas.',
  },
  {
    q: 'JCP entra nessa conta?',
    a: 'Não. Juros sobre capital próprio têm retenção própria, de 17,5% desde 1º de janeiro de 2026, e ficaram fora deste estudo.',
  },
  {
    q: 'Por que um dividendo do lucro de 2025 aparece na lista?',
    a: 'Porque a isenção do lucro apurado até 2025 dependia de a distribuição ser aprovada dentro do prazo. Dividendo aprovado depois, mesmo sobre o lucro de 2025, entra na regra. É o caso da CPFL Energia, que aprovou em 29/04/2026.',
  },
  {
    q: 'Quem investe por fundo ou por holding entra?',
    a: 'Este estudo olha só a pessoa física com as ações no próprio CPF. Fundo e pessoa jurídica seguem outras regras, que a página não cobre.',
  },
]

export const ESTUDO_LINKS = [
  { to: '/calculadora/ir-dividendos-jcp', titulo: 'Calculadora de IR sobre dividendos e JCP', texto: 'Informe o que recebeu no mês e veja o líquido com a regra de 2026.' },
  { to: '/guias/imposto-sobre-dividendos', titulo: 'Guia do imposto sobre dividendos', texto: 'A regra, os prazos e o que muda na declaração.' },
  { to: '/jcp', titulo: 'Juros sobre capital próprio', texto: 'O que é JCP, a diferença para o dividendo e a retenção de 17,5%.' },
  { to: '/dividendos/agenda', titulo: 'Agenda de dividendos', texto: 'Data com, data ex e data de pagamento dos próximos proventos.' },
  { to: '/estudos', titulo: 'Todos os estudos', texto: 'O achado de cada um, com a data do dado, a fonte e como citar.' },
]
