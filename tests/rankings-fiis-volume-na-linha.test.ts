/**
 * /rankings/fiis com 1 pedido em vez de 55 (auditoria 17/12/2026, #74).
 * Com `volume` e `volume_price_date` nas linhas do ranking de DY (contrato da
 * leva 2b do backend), o recorte de liquidez sai das próprias linhas; sem os
 * campos (backend antigo), /tickers/{t} um a um, como hoje. Com os mesmos
 * dados, o recorte publicado é o mesmo nos dois formatos.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  candidatosFiis, lerVolumeTicker, recorteDyFiis, recorteLiquidezFiis, volumesDasLinhas,
  type LinhaBruta, type VolumeLido,
} from '../app/utils/rankingsRecorte.ts'

const fx = JSON.parse(readFileSync(new URL('./fixtures/rankings-fiis-volumes-2026-12-17.json', import.meta.url), 'utf8')) as {
  rows: LinhaBruta[]
  tickers: Record<string, { volume: number | null, price_date: string | null, market_price: number | null }>
}

/** O caminho da página: volumes da linha + /tickers/{t} só dos que faltam. */
function pacote(rows: LinhaBruta[], tickers: typeof fx.tickers) {
  const pedidos: string[] = []
  const { volumes: daLinha, faltam } = volumesDasLinhas(rows, candidatosFiis(rows))
  const lidos: Record<string, VolumeLido> = {}
  for (const t of faltam) {
    pedidos.push(`/tickers/${t}`)
    const lido = lerVolumeTicker({ data: tickers[t] })
    if (lido?.priceDate) lidos[t] = lido
  }
  return { pedidos, dy: recorteDyFiis(rows), liquidez: recorteLiquidezFiis(rows, { ...daLinha, ...lidos }) }
}

// "mesmos dados": a cotação de /tickers/{t} é a da linha (mesmo pregão), o volume é o do contrato
const tickers = Object.fromEntries(fx.rows.map((r) => [r.ticker!, { ...fx.tickers[r.ticker!]!, market_price: Number(r.market_price) }]))
const antigas = fx.rows
const novas = fx.rows.map((r) => ({ ...r, volume: tickers[r.ticker!]!.volume, volume_price_date: tickers[r.ticker!]!.price_date }))

test('mesmos dados, os dois formatos: o mesmo recorte de DY e de liquidez', () => {
  const a = pacote(antigas, tickers)
  const n = pacote(novas, tickers)
  assert.ok(a.liquidez.itens.length >= 10)
  assert.deepEqual(n.liquidez, a.liquidez)
  assert.deepEqual(n.dy, a.dy)
})

test('contagem: backend antigo pede /tickers de cada candidato; com os campos, nenhum', () => {
  assert.equal(pacote(antigas, tickers).pedidos.length, candidatosFiis(antigas).length)
  assert.ok(candidatosFiis(antigas).length >= 50)
  assert.equal(pacote(novas, tickers).pedidos.length, 0)
})

test('volume nulo ou zero na linha = sem volume (nunca zero publicado, sem pedido)', () => {
  const rows = novas.map((r, i) => (i < 2 ? { ...r, volume: i === 0 ? null : 0 } : r))
  const { volumes, faltam } = volumesDasLinhas(rows, candidatosFiis(rows))
  assert.equal(faltam.length, 0)
  assert.equal(volumes[rows[0]!.ticker!], undefined)
  assert.equal(volumes[rows[1]!.ticker!], undefined)
  for (const it of recorteLiquidezFiis(rows, volumes).itens) assert.notEqual(it.ticker, rows[0]!.ticker)
})

test('volume de outro pregão: só esse papel cai no caminho de /tickers/{t} (a cotação do dia do volume vem de lá)', () => {
  const rows = novas.map((r, i) => (i === 3 ? { ...r, volume_price_date: '2026-12-16' } : r))
  const { faltam } = volumesDasLinhas(rows, candidatosFiis(rows))
  assert.deepEqual(faltam, [rows[3]!.ticker])
})

test('a página usa volumesDasLinhas e só busca os que faltam', () => {
  const src = readFileSync(new URL('../app/pages/rankings/fiis.vue', import.meta.url), 'utf8')
  assert.match(src, /volumesDasLinhas\(rows, candidatosFiis\(rows\)\)/)
  assert.match(src, /query: \{ tickers: faltam\.join\(','\) \}/)
})
