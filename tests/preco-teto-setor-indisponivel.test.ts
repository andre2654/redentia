/**
 * Página por ativo: média do setor INDISPONÍVEL (timeout/erro) ≠ setor SEM média
 * (auditoria 17/12/2026, #16b). O conteúdo é o mesmo nos dois casos (o método
 * fica de fora); só o indisponível marca a resposta para sair sem cache
 * compartilhado, e não é memorizado.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'

function api(setor: string, falhaSetor: () => unknown) {
  const chamadas: string[] = []
  globais({
    createError: (o: Record<string, unknown>) => Object.assign(new Error(String(o.statusMessage)), o),
    $fetch: async (url: string) => {
      chamadas.push(url)
      if (url.endsWith('/tickers/B3SA3')) return { data: { ticker: 'B3SA3', name: 'B3', type: 'STOCK', market_price: 14.35, sector: setor } }
      if (url.endsWith('/fundamentals/B3SA3/overview')) return { data: { key_statistics: { trailing_eps: 1.2 } } }
      if (url.endsWith('/dividends/B3SA3')) return { data: [] }
      if (url.endsWith('/sectors')) return { data: [{ slug: 's-' + setor.toLowerCase(), name: setor }] }
      if (url.includes('/sectors/')) return falhaSetor()
      throw new Error('rota inesperada ' + url)
    },
  })
  return chamadas
}

test('setor com 503: indisponível, sem média no conteúdo, não memorizado', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  api('Alfa', () => { throw Object.assign(new Error('503'), { statusCode: 503 }) })
  const i = await insumosPrecoTeto('/api/backend', 'B3SA3')
  assert.equal(i.setorIndisponivel, true)
  assert.equal(i.sectorPL, 0)
  assert.equal(i.sectorPLFonte, 'ausente')
  // a próxima consulta tenta de novo (a falha não virou veredito)
  const chamadas = api('Alfa', () => ({ aggregates: { avg_trailing_pe: 11 } }))
  const j = await insumosPrecoTeto('/api/backend', 'B3SA3')
  assert.ok(chamadas.some(u => u.includes('/sectors/s-alfa/')))
  assert.equal(j.setorIndisponivel, false)
  assert.equal(j.sectorPL, 11)
})

test('setor sem média (resposta sem P/L ou 404): veredito, mesmo conteúdo, sem marca', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  api('Beta', () => ({ aggregates: { avg_trailing_pe: null }, data: [] }))
  const i = await insumosPrecoTeto('/api/backend', 'B3SA3')
  assert.equal(i.setorIndisponivel, false)
  assert.equal(i.sectorPL, 0)
  assert.equal(i.sectorPLFonte, 'ausente')
  api('Gama', () => { throw Object.assign(new Error('404'), { statusCode: 404 }) })
  const j = await insumosPrecoTeto('/api/backend', 'B3SA3')
  assert.equal(j.setorIndisponivel, false)
  assert.equal(j.sectorPLFonte, 'ausente')
})

test('sem LPA positivo o setor não conta: falha nele não marca a página', async () => {
  const { insumosPrecoTeto } = await import('../app/composables/usePrecoTetoTicker.ts')
  globais({
    $fetch: async (url: string) => {
      if (url.endsWith('/tickers/B3SA3')) return { data: { ticker: 'B3SA3', name: 'B3', type: 'STOCK', market_price: 14.35, sector: 'Delta' } }
      if (url.endsWith('/fundamentals/B3SA3/overview')) return { data: { key_statistics: { trailing_eps: -1 } } }
      if (url.endsWith('/dividends/B3SA3')) return { data: [{ payment_date: '2026-06-01', ex_date: '2026-05-20', rate: '1' }] }
      throw Object.assign(new Error('503'), { statusCode: 503 })
    },
  })
  const i = await insumosPrecoTeto('/api/backend', 'B3SA3')
  assert.equal(i.setorIndisponivel, false)
})
