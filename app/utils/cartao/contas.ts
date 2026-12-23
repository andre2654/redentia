/**
 * De um endereço de calculadora para o cartão dela. A lista `CONTAS` é fechada: só existe imagem
 * para o que está aqui, com os números relidos e refeitos pela mesma função da página. Parâmetro
 * desconhecido é ignorado, número fora do limite cai no limite da calculadora, e nenhum texto do
 * endereço vai para a imagem.
 *
 * Conta nova: escreva a função aqui, diga em `parametros` quais chaves da query ela lê e passe
 * `cartao: () => cartaoDoLink('nome', route.query)` no usePageSeo da página.
 */
import { simularJuros } from '../juros-compostos.ts'
import { JUROS_PADRAO, estadoComSemente, sementeDaQuery } from '../juros/semente.ts'
import { porCento, reaisCurtos, reaisExatos } from './dinheiro.ts'
import type { Cartao } from './desenho.ts'

export type ConsultaDoCartao = Record<string, unknown>

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

function prazoPorExtenso(meses: number): string {
  if (meses < 24 && meses % 12) return plural(meses, 'mês', 'meses')
  const anos = Math.floor(meses / 12)
  const resto = meses % 12
  const parteDosAnos = plural(anos, 'ano', 'anos')
  return resto ? `${parteDosAnos} e ${plural(resto, 'mês', 'meses')}` : parteDosAnos
}

function juros(q: ConsultaDoCartao): Cartao | null {
  const e = estadoComSemente(JUROS_PADRAO, sementeDaQuery(q))
  const r = simularJuros(e)
  if (!Number.isFinite(r.total) || r.investido <= 0 || r.meses < 1) return null
  const bolso = [
    e.inicial > 0 ? `${reaisExatos(e.inicial)} hoje` : '',
    e.mensal > 0 ? `${reaisExatos(e.mensal)} por mês` : '',
  ].filter(Boolean).join(' e ')
  const taxa = `${porCento(e.taxa)} ao ${e.unidadeTaxa === 'mes' ? 'mês' : 'ano'}`
  const prazo = prazoPorExtenso(r.meses)
  return {
    frase: `${bolso} viram ${reaisCurtos(r.total)} em ${prazo}`,
    olho: `${bolso}, a ${taxa}, por ${prazo}`,
    numero: reaisCurtos(r.total),
    apoio: r.juros > 0
      ? `${reaisCurtos(r.investido)} saem do seu bolso. ${reaisCurtos(r.juros)} são juros.`
      : `${reaisCurtos(r.investido)} saem do seu bolso.`,
    desenho: {
      tipo: 'curva',
      valores: [e.inicial, ...r.porMes.map(l => l.saldo)],
      base: [e.inicial, ...r.porMes.map(l => l.investido)],
    },
    etiqueta: `em ${prazo}`,
    aviso: 'Valor bruto, antes do imposto. É uma conta, não uma recomendação.',
  }
}

interface Conta {
  /** as chaves da query que a conta lê, na ordem em que entram no endereço da imagem */
  parametros: readonly string[]
  montar: (q: ConsultaDoCartao) => Cartao | null
}

/** O nome do cartão é o fim do endereço da página: /calculadora/juros-compostos → juros-compostos. */
const CONTAS: Readonly<Record<string, Conta>> = Object.freeze({
  'juros-compostos': {
    parametros: ['initial', 'monthly', 'rate', 'rateMonthly', 'rateUnit', 'years', 'months', 'inflation', 'correct'],
    montar: juros,
  },
})

export const NOMES_DOS_CARTOES = Object.freeze(Object.keys(CONTAS))

const conta = (nome: string) => (Object.hasOwn(CONTAS, nome) ? CONTAS[nome]! : null)

export function cartaoDaConta(nome: string, q: ConsultaDoCartao): Cartao | null {
  return conta(nome)?.montar(q) ?? null
}

export interface CartaoDoLink {
  /** caminho da imagem, com a query da conta */
  src: string
  /** a query da conta, para o og:url: o Facebook lê a prévia no og:url, não no endereço mandado */
  consulta: string
  /** título e descrição da prévia; nulos quando o link não traz conta nenhuma (ficam os da página) */
  frase: string | null
  descricao: string | null
}

/** O WhatsApp mostra umas 80 letras da descrição: o convite entra só quando cabe inteiro. */
const CONVITE = ' Faça com os seus números.'
const descrever = (apoio: string) => (apoio.length + CONVITE.length <= 80 ? apoio + CONVITE : apoio)

/** O que a página põe no usePageSeo. Só as chaves da conta entram no endereço, sempre na mesma ordem. */
export function cartaoDoLink(nome: string, query: ConsultaDoCartao): CartaoDoLink | null {
  const c = conta(nome)
  const cartao = c?.montar(query)
  if (!c || !cartao) return null
  const consulta = new URLSearchParams()
  for (const chave of c.parametros) {
    const bruto = query[chave]
    const valor = Array.isArray(bruto) ? bruto[0] : bruto
    if (typeof valor === 'string' && valor !== '' && valor.length <= 24) consulta.set(chave, valor)
  }
  const texto = consulta.toString()
  return { src: `/cartao/${nome}.png${texto ? `?${texto}` : ''}`, consulta: texto, frase: texto ? cartao.frase : null, descricao: texto ? descrever(cartao.apoio) : null }
}
