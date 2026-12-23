/**
 * /imposto-de-renda: a lista de papéis com o CNPJ de cada um, a busca e como
 * declarar em quatro passos. Só entra aqui o que não muda de um ano para o
 * outro: nada de código do bem, número de linha do programa ou data de entrega.
 */
import { faixaNormalizada, normBusca } from '../../utils/buscaRanking.ts'
import { CADASTRO_IR, FONTES_DO_CADASTRO, type TipoDoPapel } from './cadastro.ts'

export interface PapelDaLista {
  ticker: string
  nome: string
  cnpj: string | null
}

export const IR_PATH = '/imposto-de-renda'
export const IR_TITLE = 'CNPJ de ações e FIIs para o Imposto de Renda'
export const IR_DESCRIPTION = `O CNPJ de ${Object.keys(CADASTRO_IR).length} ações e fundos imobiliários, pelo cadastro da CVM. Procure pelo código ou pelo nome e copie o texto pronto para a declaração.`
/** O dia do arquivo mais novo da CVM. */
export const IR_DADO_EM = Object.values(FONTES_DO_CADASTRO).map((f) => f.data).sort().at(-1)!

/** O manual da Receita e o Perguntas e Respostas sustentam cada passo (custo: 7 e 719; soma: 720; informe: 55). */
export const IR_PASSOS = [
  {
    title: 'Junte os informes de rendimentos',
    html: 'O informe da empresa vem do banco escriturador. O do fundo imobiliário, do administrador. Quando a CVM traz o nome, ele está na página do papel.',
  },
  {
    title: 'Crie um item por papel em Bens e Direitos',
    html: 'PETR3 e PETR4 são dois itens, com o mesmo CNPJ. O mesmo papel em duas corretoras é um item só, com a soma.',
  },
  {
    title: 'Declare pelo que você pagou',
    html: 'O valor é o custo do que você tinha em 31 de dezembro, não a cotação. A página do papel monta o texto da discriminação para copiar.',
  },
  {
    title: 'Lance o que recebeu e o que vendeu',
    html: 'Dividendo, JCP e rendimento de fundo vão como estão no informe. O lucro de venda que paga imposto vai na ficha de renda variável, mês a mês.',
  },
]

/** A nota de corretagem escreve "PETROBRAS PN" e "TAESA UNT": o tipo também serve para achar. */
const TIPO_NA_BUSCA: Record<TipoDoPapel, string> = {
  on: 'acoes on',
  pn: 'acoes pn',
  pna: 'acoes pna',
  pnb: 'acoes pnb',
  pnc: 'acoes pnc',
  unit: 'units unt',
  bdr: 'bdrs',
  bonus: 'bonus',
  fii: 'fiis fundos imobiliarios',
}

const limpo = (s: string) => normBusca(s).replace(/['’]/g, '').trim()
const emPalavras = (s: string) => limpo(s).split(/[^a-z0-9]+/).filter(Boolean)

const PAPEIS = Object.entries(CADASTRO_IR)
  .map(([ticker, p]) => {
    const palavras = emPalavras(`${ticker} ${p.nome} ${p.registro ?? ''} ${TIPO_NA_BUSCA[p.tipo]}`)
    return {
      papel: { ticker, nome: p.nome, cnpj: p.cnpj } as PapelDaLista,
      fundo: p.tipo === 'fii',
      codigo: ticker.toLowerCase(),
      nome: limpo(p.nome),
      palavras,
      comAntes: p.antes ? [...palavras, ...emPalavras(p.antes)] : [],
      digitos: (p.cnpj ?? '').replace(/\D/g, ''),
    }
  })
  .sort((a, b) => (a.codigo < b.codigo ? -1 : 1))

export const IR_GRUPOS: { id: string; titulo: string; papeis: PapelDaLista[] }[] = [
  { id: 'acoes', titulo: 'Ações, units e BDRs', papeis: PAPEIS.filter((p) => !p.fundo).map((p) => p.papel) },
  { id: 'fundos', titulo: 'Fundos imobiliários', papeis: PAPEIS.filter((p) => p.fundo).map((p) => p.papel) },
]

/**
 * Pelo código, pelo nome, pela razão social ou pelo CNPJ, com ou sem os
 * pontos, na régua da busca do site. null: nada digitado, vale a lista inteira.
 */
export function buscarPapel(texto: string): PapelDaLista[] | null {
  // "cnpj da vale": a palavra diz o que a pessoa quer, não o nome do papel
  const q = limpo(limpo(texto).replace(/\bcnpj\b/, ''))
  if (!/[a-z0-9]/.test(q)) return null
  const junto = q.replace(/[\s./-]/g, '')
  const eCnpj = /^\d{5,14}$/.test(junto)
  const palavras = emPalavras(q).filter((w) => !/^(d[aeo]s?|e)$/.test(w))
  const temPalavra = palavras.some((w) => w.length > 1)
  const casa = (lista: string[]) => temPalavra && palavras.every((w) => lista.some((x) => x.startsWith(w)))
  const faixaDe = (p: (typeof PAPEIS)[number]) => {
    // o teclado do celular separa "itsa 4"
    if (p.codigo === junto || (eCnpj && p.digitos.startsWith(junto))) return 0
    const faixa = faixaNormalizada(q, p.codigo, p.nome)
    // por último, palavra por palavra, com a razão social, que é o nome que vem
    // no informe: "guararapes" acha a Riachuelo
    return faixa < 0 && casa(p.palavras) ? 6 : faixa
  }
  const achados = PAPEIS
    .map((p) => ({ papel: p.papel, faixa: faixaDe(p) }))
    .filter((x) => x.faixa >= 0)
    .sort((a, b) => a.faixa - b.faixa)
  // nada com o nome de agora: vale o de antes, "eletrobras" acha a Axia
  return (achados.length ? achados : PAPEIS.filter((p) => casa(p.comAntes))).map((x) => x.papel)
}
