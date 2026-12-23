/**
 * /estudos: os estudos da Aportou, do mais novo para o mais antigo.
 *
 * Estudo novo entra com uma linha no alto da lista. A página e os dados
 * estruturados saem daqui, e tests/estudos-indice.test.ts cobra que cada linha
 * tenha página, data do dado e fonte.
 */
import { MONTH_LONG_PT } from '../../utils/format.ts'
import { DADO_EM, ESTUDO_PATH, medianaDaPosicao, reaisCurto } from './imposto-dividendos-2026.ts'

export const ESTUDOS_PATH = '/estudos'
export const ESTUDOS_TITLE = 'Estudos sobre investimentos no Brasil'
export const ESTUDOS_DESCRIPTION = 'Os estudos da Aportou com dados da B3, do Tesouro Nacional e do Banco Central: o achado em uma frase, a data do dado, a fonte e como citar.'

export interface EstudoDaLista {
  path: string
  /** o achado em uma frase, com o número principal */
  achado: string
  /** até quando vai o dado: 'AAAA-MM-DD', ou 'AAAA-MM' quando a fonte publica por mês */
  dadoAte: string
  /** quem publica o dado */
  fonte: string
}

export const ESTUDOS: readonly EstudoDaLista[] = [
  // Bolsa e cidades: frase e data escritas à mão até a página de cada um entrar; depois, trocar
  // pelas constantes do estudo, como na linha do imposto. A da bolsa sai de ano-2026.ts, até CHEGADA:
  // `${CONTAGEM.ganharamDoCdi} das ${CONTAGEM.acoes} ações que estavam no Ibovespa em ${dataDoDado(CARTEIRA_DE)} ganharam do CDI em 2026, com proventos`
  { path: '/estudos/bolsa-2026', achado: 'Quantas das 76 ações que estavam no Ibovespa em 23/12/2026 ganharam do CDI em 2026', dadoAte: '2026-12-22', fonte: 'B3 e Banco Central' },
  // "e já investiu" sustenta a frase: entre todos os que se cadastraram no Tesouro no ano, a parte de 16 a 19 anos cai pela metade
  { path: '/estudos/quem-entrou-no-tesouro-direto-por-cidade-2026', achado: 'Mais de um terço de quem entrou no Tesouro Direto em 2026 e já investiu tem de 16 a 19 anos', dadoAte: '2026-11', fonte: 'Tesouro Nacional' },
  // "a retenção", e não "o imposto": a mesma lei tem a tributação mínima anual, que o estudo não mede
  { path: ESTUDO_PATH, achado: `A retenção de 10% sobre dividendos só alcançou quem tinha, na mediana do Ibovespa, ${reaisCurto(medianaDaPosicao())} numa única ação`, dadoAte: DADO_EM, fonte: 'B3' },
]

/** O achado como a página mostra: "R$ 3,8 milhões" e "16 a 19 anos" não se partem no fim da linha. */
export function achadoNaTela(achado: string): string {
  return achado.replace(/R\$\s[\d.,]+\s\S+|\d+ a \d+ \S+/g, (n) => n.replace(/\s/g, '\u00a0'))
}

/** "22/12/2026" para o dia; "novembro de 2026" para o mês. */
export function dataDoDado(iso: string): string {
  const [ano, mes, dia] = iso.split('-')
  return dia ? `${dia}/${mes}/${ano}` : `${MONTH_LONG_PT[Number(mes) - 1]} de ${ano}`
}
