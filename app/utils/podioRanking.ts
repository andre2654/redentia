import type { RankingColumnKey, RankingRowApi, TesouroRankingRow } from '~/types/rankings'
import type { LinhaAcaoDividendo } from './acoesDividendos'
import type { LinhaPublicada } from './rankingsRecorte'
import { RANKING_COLUMNS, rankingName, rankingTicker, rankingPrice } from './rankings'

export interface DestaqueRanking {
  nome: string
  ticker?: string
  valor: string
  preco?: string
  to: string
  numero?: number | null
}
export function podioRanking(rows: RankingRowApi[], principal: RankingColumnKey): DestaqueRanking[] {
  const col = RANKING_COLUMNS[principal]
  return rows.slice(0, 3).map(row => {
    const ticker = rankingTicker(row)
    return { ticker, nome: rankingName(row), valor: col.format(row), preco: rankingPrice(row),
      numero: col.raw(row), to: '/asset/' + ticker }
  })
}
export function podioRecorte(rows: LinhaPublicada[]): DestaqueRanking[] {
  return rows.slice(0, 3).map(row => ({
    ticker: row.ticker, nome: row.nome, valor: row.numeros[0]!.valor,
    preco: row.numeros[1]?.valor, to: '/asset/' + row.ticker,
  }))
}
export function podioTesouro(rows: TesouroRankingRow[]): DestaqueRanking[] {
  return rows.slice(0, 3).map(row => ({ nome: row.name, valor: row.rate, to: '/tesouro/' + row.slug }))
}

export function podioDividendos(rows: LinhaAcaoDividendo[], mensal = false): DestaqueRanking[] {
  return rows.slice(0, 3).map(row => ({
    ticker: row.ticker, nome: row.nome, valor: mensal ? row.mesesTexto : row.dyTexto ?? '—',
    to: '/dividendos/' + row.ticker,
  }))
}
