import type { HojeDaApi } from './diaDaCarteira.ts'
import { cotacaoPendente } from './carteira-agora.ts'

export interface ImpactoDoPregao {
  ticker: string
  nome: string
  valor: number
  pontos: number
  variacao: number | null
}

// A variação de uma ação e a contribuição dela no resultado são grandezas diferentes.
// O denominador é o mesmo do retorno do dia, antes do movimento de preços.
export function impactosDoPregao(hoje?: HojeDaApi | null): ImpactoDoPregao[] {
  const totais = hoje?.totals
  if (!hoje?.price_dates?.today || !totais || !(totais.value_d1 > 0) ||
      totais.day_change_pct == null || totais.day_change_amount == null) return []
  const porAtivo = new Map<string, ImpactoDoPregao>()
  for (const p of hoje.positions ?? []) {
    const ticker = p.ticker.trim().toUpperCase()
    if (!ticker || p.day_change_amount == null || !Number.isFinite(p.day_change_amount) ||
        cotacaoPendente(ticker, hoje.flags, p.flags)) continue
    const item = porAtivo.get(ticker) ?? { ticker, nome: p.name || ticker, valor: 0, pontos: 0, variacao: p.day_change_pct }
    if (p.day_change_pct !== item.variacao) item.variacao = null
    item.valor += p.day_change_amount
    item.pontos = item.valor / totais.value_d1 * 100
    porAtivo.set(ticker, item)
  }
  return [...porAtivo.values()].filter(i => Math.abs(i.valor) >= .005)
    .sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor))
}

export function perguntaDoPregao(data?: string | null) {
  if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return 'Como foi o último pregão da minha carteira?'
  return 'Quais ativos mais influenciaram o resultado da minha carteira em ' + data.split('-').reverse().join('/') + ' e por quê?'
}
