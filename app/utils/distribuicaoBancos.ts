import type { CarteiraAllocationVM } from '~/types/carteira'

const tons = ['--nu-blue', '--nu-navy', '--nu-blue-soft', '--nu-sage', '--nu-amber-fill']
const percentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, style: 'percent' })
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

// Só agrega as posições já avaliadas pela carteira. Um banco sem nome
// continua no denominador e nunca é atribuído a uma conexão por aproximação.
export function distribuicaoBancos(linhas: { institution: string | null; value: number }[]): CarteiraAllocationVM[] {
  const grupos = new Map<string, number>()
  const semNome = 'Sem instituição'
  let total = 0
  for (const linha of linhas) {
    if (!Number.isFinite(linha.value) || linha.value <= 0) continue
    const nome = linha.institution?.trim() || semNome
    grupos.set(nome, (grupos.get(nome) ?? 0) + linha.value)
    total += linha.value
  }
  if (!total || (grupos.size === 1 && grupos.has(semNome))) return []
  return [...grupos].sort((a, b) => b[1] - a[1]).map(([name, valor], i) => ({
    name, pctNum: valor / total * 100, pct: percentual.format(valor / total),
    val: moeda.format(valor), color: 'var(' + tons[i % tons.length] + ')',
  }))
}
