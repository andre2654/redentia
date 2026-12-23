/**
 * O texto pronto para a discriminação de Bens e Direitos, em
 * /imposto-de-renda/{TICKER}. O manual da Receita pede a quantidade e o tipo do
 * papel. Os dois números são digitados na página e a conta roda no navegador.
 *
 * O texto vai ser colado em outro programa: só letra e sinal comuns. O
 * Intl põe um espaço especial depois do "R$", por isso o cifrão é escrito aqui.
 */
import type { TipoDoPapel } from '../content/imposto-de-renda/cadastro.ts'
import { lerValorBr } from './quanto-rende.ts'

export interface PapelDoTexto {
  ticker: string
  nome: string
  tipo: TipoDoPapel
  /** null: a CVM não confirmou, e a pessoa completa com o do informe */
  cnpj: string | null
}

const LACUNA = '____'

/** O que vem entre a quantidade e o nome. */
const PAPEL: Record<TipoDoPapel, [um: string, varios: string]> = {
  on: ['ação ordinária de', 'ações ordinárias de'],
  pn: ['ação preferencial de', 'ações preferenciais de'],
  pna: ['ação preferencial classe A de', 'ações preferenciais classe A de'],
  pnb: ['ação preferencial classe B de', 'ações preferenciais classe B de'],
  pnc: ['ação preferencial classe C de', 'ações preferenciais classe C de'],
  unit: ['unit de', 'units de'],
  bdr: ['BDR de', 'BDRs de'],
  bonus: ['bônus de subscrição de', 'bônus de subscrição de'],
  fii: ['cota do fundo imobiliário', 'cotas do fundo imobiliário'],
}

const nfQuantidade = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 8 })
const nfCusto = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "1.200" e "R$ 1.050,50" viram número. Vazio, zero e texto sem número: null. */
export function lerNumeroDigitado(texto: string): number | null {
  const n = lerValorBr(texto)
  return n !== null && n > 0 ? n : null
}

export function textoDaDiscriminacao(p: PapelDoTexto, quantidade: number | null, custo: number | null): string {
  const qtd = quantidade === null ? LACUNA : nfQuantidade.format(quantidade)
  const papel = PAPEL[p.tipo][quantidade === 1 ? 0 : 1]
  const reais = custo === null ? LACUNA : nfCusto.format(custo)
  return `${qtd} ${papel} ${p.nome} (${p.ticker}), CNPJ ${p.cnpj ?? LACUNA}, custo de R$ ${reais}`
}

/** O que ainda é lacuna no texto, para o aviso da cópia: "a quantidade e o custo". Vazio quando nada falta. */
export function faltaNaDiscriminacao(p: PapelDoTexto, quantidade: number | null, custo: number | null): string {
  return new Intl.ListFormat('pt-BR').format([
    ...(quantidade === null ? ['a quantidade'] : []),
    ...(p.cnpj === null ? ['o CNPJ'] : []),
    ...(custo === null ? ['o custo'] : []),
  ])
}
