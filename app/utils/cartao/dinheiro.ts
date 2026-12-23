/**
 * Dinheiro do cartão. O número grande é curto ("R$ 429 mil", "R$ 1,03 milhão") para caber em corpo
 * alto; abaixo de R$ 100 mil sai inteiro. O arredondamento nunca muda a palavra errada de lugar:
 * R$ 999.600 é "R$ 1 milhão", não "R$ 1.000 mil".
 */
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const centavos = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Três algarismos no máximo: 1,03 · 12,4 · 429. */
function curto(v: number): string {
  const casas = v < 10 ? 2 : v < 100 ? 1 : 0
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(v)
}

export function reaisCurtos(v: number): string {
  const sinal = v < 0 ? '-' : ''
  const a = Math.abs(v)
  if (a < 99_999.5) return `${sinal}R$ ${inteiro.format(a)}`
  if (a < 999_500) return `${sinal}R$ ${inteiro.format(a / 1_000)} mil`
  for (const [divisor, um, varios] of [[1e6, 'milhão', 'milhões'], [1e9, 'bilhão', 'bilhões'], [1e12, 'trilhão', 'trilhões']] as const) {
    const texto = curto(a / divisor)
    if (texto === '1.000' && divisor < 1e12) continue
    if (a / divisor < 1_000 || divisor === 1e12) return `${sinal}R$ ${texto} ${Number(texto.replace(/\./g, '').replace(',', '.')) < 2 ? um : varios}`
  }
  return `${sinal}R$ ${inteiro.format(a)}`
}

/** O que a pessoa digitou: inteiro sem centavos, quebrado com dois. */
export function reaisExatos(v: number): string {
  return `R$ ${Number.isInteger(v) ? inteiro.format(v) : centavos.format(v)}`
}

/** Taxa como a pessoa escreveu: 11%, 0,8%, 12,5%. Recebe em %, não em fração. */
export function porCento(v: number): string {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(v)}%`
}
