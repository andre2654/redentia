/**
 * A data do "Atualizado em" num formato só: dd/mm/aaaa (segunda passada,
 * 08/12/2026; o canvas usa este). Aceita o que as páginas já passam: Date,
 * ISO ("2026-04-30" ou com hora), "30/04/2026" e o texto por extenso que o
 * toLocaleDateString('pt-BR', { month: 'long' }) devolve ("30 de abril de 2026").
 * Sem data reconhecível, devolve o texto como veio (nunca some com a data).
 */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const dois = (n: number) => String(n).padStart(2, '0')

export function dataDoPe(valor: Date | string | null | undefined): string {
  if (valor == null || valor === '') return ''
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return ''
    return `${dois(valor.getUTCDate())}/${dois(valor.getUTCMonth() + 1)}/${valor.getUTCFullYear()}`
  }
  const t = valor.trim()
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(t)) return t
  const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`
  const extenso = t.toLowerCase().match(/^(\d{1,2})\s+de\s+([a-zç]+)\.?\s+de\s+(\d{4})$/)
  if (extenso) {
    const m = MESES.findIndex((nome) => nome.startsWith(extenso[2]!.slice(0, 3)))
    if (m >= 0) return `${dois(+extenso[1]!)}/${dois(m + 1)}/${extenso[3]}`
  }
  return t
}
