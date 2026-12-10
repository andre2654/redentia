// A conta do patrimônio necessário da calculadora de aposentadoria, num lugar
// só (revisão de SEO, 10/12/2026). A CalcRetirementSection usa esta função na
// meta do gráfico e no "E se eu viver com 80%"; a página /calculadora/aposentadoria
// usa a mesma função na resposta direta e na tabela "viver de renda", no HTML
// do servidor. Patrimônio = renda mensal × 12 ÷ taxa anual de saque.
// Na calculadora a renda entra corrigida pela inflação até o dia de se aposentar
// e já sem o INSS; aqui a página usa a renda em reais de hoje, sem INSS.

/** Taxa de saque da regra dos 4% (Trinity Study), a do texto da página. */
export const TAXA_REGRA_4 = 4
/** "Retorno depois" padrão da calculadora (CalcRetirementSection, PADRAO.withdrawal). */
export const TAXA_PADRAO_CALCULADORA = 6

/** Patrimônio que sustenta `rendaMensal` sacando `taxaAnualPct`% ao ano. */
export function patrimonioParaRenda(rendaMensal: number, taxaAnualPct: number): number {
  if (!(taxaAnualPct > 0)) return Number.POSITIVE_INFINITY
  return (rendaMensal * 12) / (taxaAnualPct / 100)
}

/** As rendas da tabela "quanto preciso para viver de renda". */
export const RENDAS_VIVER_DE_RENDA = [2000, 3000, 5000, 10000, 20000] as const

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** R$ 1.500.000 (sem centavos, com o espaço fixo trocado por espaço comum). */
export function reaisInteiros(v: number): string {
  return reais.format(Math.round(v)).replace(/ /g, ' ')
}

/** As linhas da tabela: renda por mês, patrimônio a 4% e a 6%. */
export function linhasViverDeRenda(): string[][] {
  return RENDAS_VIVER_DE_RENDA.map((renda) => [
    reaisInteiros(renda),
    reaisInteiros(patrimonioParaRenda(renda, TAXA_REGRA_4)),
    reaisInteiros(patrimonioParaRenda(renda, TAXA_PADRAO_CALCULADORA)),
  ])
}
