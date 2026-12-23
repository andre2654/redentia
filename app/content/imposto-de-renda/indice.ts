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
  /** achado pelo nome ou pelo código de antes: o CNPJ é o do papel de agora */
  deAntes?: boolean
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
  on: 'acao acoes on',
  pn: 'acao acoes pn',
  pna: 'acao acoes pna',
  pnb: 'acao acoes pnb',
  pnc: 'acao acoes pnc',
  unit: 'units unt',
  bdr: 'bdrs',
  bonus: 'bonus',
  fii: 'fiis fundos imobiliarios',
}

/** A marca que a pessoa conhece, quando nem o nome da empresa nem a razão social a trazem. */
const MARCA_NA_BUSCA: Partial<Record<string, string>> = { MGLU3: 'Magalu', VIVT3: 'Vivo', RADL3: 'RD Saúde' }

/** O que vem em volta do papel: para que a pessoa procura, e as siglas da nota (NM, N1, ED, CI). */
const ASSUNTO = 'cnpj qual imposto renda irpf informes rendimentos como declarar declaracao para pra no na os as de dos das acao acoes cotas sa nm n1 n2 ed ej er ci pax'.split(' ')
/** O começo da palavra já vale, senão a lista some enquanto a pessoa ainda digita. */
const doAssunto = (palavra: string) => {
  const w = palavra.replace(/[^a-z0-9]/g, '')
  return /^2(0\d{0,2})?$/.test(w) || ASSUNTO.some((a) => a.startsWith(w))
}

const limpo = (s: string) => normBusca(s).replace(/['’]/g, '').trim()
const emPalavras = (s: string) => limpo(s).split(/[^a-z0-9]+/).filter(Boolean)
/** A nota também cola o nome: ITAUUNIBANCO, PLANOEPLANO. */
const colado = (s: string) => limpo(s).replace(/&/g, 'e').replace(/[^a-z0-9]/g, '')

const PAPEIS = Object.entries(CADASTRO_IR)
  .map(([ticker, p]) => {
    const nomeColado = colado(p.nome)
    const palavras = emPalavras(`${ticker} ${p.nome} ${nomeColado} ${MARCA_NA_BUSCA[ticker] ?? ''} ${p.registro ?? ''} ${TIPO_NA_BUSCA[p.tipo]}`)
    return {
      papel: { ticker, nome: p.nome, cnpj: p.cnpj } as PapelDaLista,
      fundo: p.tipo === 'fii',
      codigo: ticker.toLowerCase(),
      nome: limpo(p.nome),
      nomeColado,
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

const deAntes = (p: (typeof PAPEIS)[number]): PapelDaLista => ({ ...p.papel, deAntes: true })

/**
 * Pelo código, pelo nome, pela razão social ou pelo CNPJ, com ou sem os
 * pontos, na régua da busca do site. null: nada digitado, ou só o assunto
 * ("cnpj", "imposto de renda"), e vale a lista inteira.
 */
export function buscarPapel(texto: string): PapelDaLista[] | null {
  const q = limpo(texto)
  if (!/[a-z0-9]/.test(q)) return null
  const achados = procurar(q)
  if (achados.length) return achados
  // o código basta, esteja onde estiver na frase; "petr4f" é ele no fracionário
  const codigos = [...q.matchAll(/\b([a-z][a-z0-9]{3}) ?(\d{1,2}) ?f?\b/g)].map((m) => `${m[1]}${m[2]}`)
  const doCodigo = PAPEIS.flatMap((p) => {
    if (codigos.includes(p.codigo)) return p.papel
    return codigos.some((c) => p.comAntes.includes(c)) ? deAntes(p) : []
  })
  if (doCodigo.length) return doCodigo
  // "cnpj da vale para imposto de renda": sai o assunto do começo e, do fim, uma
  // palavra por vez até achar, porque há nome que termina nele, como Maxi Renda
  const palavras = q.split(/\s+/)
  while (palavras.length && doAssunto(palavras[0]!)) palavras.shift()
  if (!palavras.length) return null
  let doNome = procurar(palavras.join(' '))
  while (!doNome.length && doAssunto(palavras[palavras.length - 1]!)) {
    palavras.pop()
    doNome = procurar(palavras.join(' '))
  }
  return doNome
}

function procurar(q: string): PapelDaLista[] {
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
    return faixa < 0 && (casa(p.palavras) || (temPalavra && p.nomeColado.startsWith(junto))) ? 6 : faixa
  }
  const achados = PAPEIS
    .map((p) => ({ papel: p.papel, faixa: faixaDe(p) }))
    .filter((x) => x.faixa >= 0)
    .sort((a, b) => a.faixa - b.faixa)
  // nada com o nome de agora: vale o de antes, "eletrobras" acha a Axia
  return achados.length ? achados.map((x) => x.papel) : PAPEIS.filter((p) => casa(p.comAntes)).map(deAntes)
}
