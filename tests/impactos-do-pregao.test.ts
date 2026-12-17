import { test } from 'node:test'
import assert from 'node:assert/strict'
import { impactosDoPregao, perguntaDoPregao } from '../app/utils/impactosDoPregao.ts'
import type { HojeDaApi } from '../app/utils/diaDaCarteira.ts'

function dia(): HojeDaApi {
  return {
    price_dates: { today: '2026-12-15' },
    totals: { day_change_pct: 1, day_change_amount: 100, value_d1: 10000 },
    positions: [
      { ticker: 'AAA3', name: 'A', asset_class: 'STOCK', value_now: 150, day_change_amount: 50, day_change_pct: 50 },
      { ticker: 'BBB4', name: 'B', asset_class: 'STOCK', value_now: 3880, day_change_amount: -120, day_change_pct: -3 },
      { ticker: 'CCC3', name: 'C', asset_class: 'STOCK', value_now: 6070, day_change_amount: 170, day_change_pct: 2.88 },
    ],
  }
}

test('o maior impacto em reais aparece primeiro, inclusive se a maior variação percentual for de outro ativo', () => {
  assert.deepEqual(impactosDoPregao(dia()).map(i => [i.ticker, +i.pontos.toFixed(3)]), [['CCC3', 1.7], ['BBB4', -1.2], ['AAA3', .5]])
})

test('consolida por ticker e omite preços pendentes e ausentes', () => {
  const d = dia()
  const pos = d.positions!
  pos.push({ ...pos[0]!, ticker: 'aaa3', day_change_amount: 70 })
  pos[1]!.flags = ['pending_today_BBB4']
  d.flags = ['pending_today_CCC3']
  pos.push({ ...pos[0]!, ticker: 'DDD3', day_change_amount: null })
  assert.deepEqual(impactosDoPregao(d).map(i => [i.ticker, i.valor]), [['AAA3', 120]])
  assert.deepEqual(impactosDoPregao({ ...d, price_dates: null }), [])
  assert.deepEqual(impactosDoPregao({ ...d, totals: { ...d.totals!, value_d1: 0 } }), [])
  assert.deepEqual(impactosDoPregao(null), [])
})

test('a pergunta leva somente a data do pregão e dispensa dados pessoais', () => {
  assert.match(perguntaDoPregao('2026-12-15'), /15\/12\/2026/)
  assert.equal(perguntaDoPregao('teste'), perguntaDoPregao())
})
