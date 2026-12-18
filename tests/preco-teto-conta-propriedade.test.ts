/**
 * Revisão da leva 2a, item 6a: a conta da Preço Teto geral de hoje
 * (montarBaseCalculadora + o aplicarBase da página) contra a publicada
 * (45a05af2, cópia literal em tests/referencias/) sobre as mesmas entradas,
 * em 3.000 bases sorteadas com semente fixa: sem proventos, provento sem data
 * de pagamento, futuro, velho, JCP, FII, valores em texto, DY estimado, LPA
 * negativo, valuation sem quote, cotação ausente, setor sem média, setor que
 * falhou. Igualdade exata do que a tela mostra (entradas, data, "estimado",
 * tetos dos controles e o resultado de cada método).
 *
 * Revisão da leva 2b: o lado de hoje é o `aplicarBase` da própria página
 * (index.vue montada na hidratação com a base no payload; o que a tela mostra
 * é lido das props do painel e dos campos), não uma reimplementação.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ladoDoNuxt, montar, preparar, tela } from './preco-teto-pagina-montada.ts'
import { contaPublicada } from './referencias/preco-teto-conta-45a05af2.ts'

const AGORA = Date.parse('2026-12-17T15:00:00-03:00')
const DIA = 24 * 3600 * 1000

function sorteio(semente: number) {
  let s = semente >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }
}

function numeroOuNada(r: () => number, base: number): unknown {
  const x = r()
  if (x < 0.15) return undefined
  if (x < 0.22) return null
  if (x < 0.27) return 0
  if (x < 0.32) return -base * r()
  if (x < 0.45) return String(Math.round(base * r() * 10000) / 10000)
  return Math.round(base * r() * 1e6) / 1e6
}

function entrada(r: () => number) {
  const tipo = r() < 0.3 ? 'REIT' : 'STOCK'
  const quote = r() < 0.1 ? null : { data: {
    market_price: numeroOuNada(r, 80), name: tipo === 'REIT' ? 'FII TESTE CI' : 'EMPRESA ON',
    price_date: r() < 0.8 ? '2026-12-17' : r() < 0.5 ? '2026-12-17T13:00:00Z' : r() < 0.5 ? null : 'ontem',
    sector: r() < 0.7 ? 'Financial Services' : r() < 0.5 ? null : '',
  } }
  const overview = r() < 0.1 ? null : { data: {
    key_statistics: r() < 0.1 ? undefined : { trailing_eps: numeroOuNada(r, 8), book_value: numeroOuNada(r, 40), dividend_yield: numeroOuNada(r, 14) },
    scrape_extras: r() < 0.5 ? undefined : { valuation: { price: numeroOuNada(r, 80), earnings_per_share: numeroOuNada(r, 8), book_value_per_share: numeroOuNada(r, 40), dividend_yield: numeroOuNada(r, 14) } },
  } }
  const n = r() < 0.2 ? 0 : Math.floor(r() * 16)
  const lista = Array.from({ length: n }, () => {
    const off = Math.floor((r() * 900 - 120) * DIA) // de 4 meses no futuro a ~2,5 anos atrás
    return {
      payment_date: r() < 0.1 ? null : r() < 0.05 ? 'data ruim' : new Date(AGORA - off).toISOString().slice(0, 10),
      ex_date: new Date(AGORA - off - 20 * DIA).toISOString().slice(0, 10),
      rate: r() < 0.1 ? null : String(Math.round(r() * 3e6) / 1e6),
      type: r() < 0.4 ? 'JCP' : tipo === 'REIT' ? 'Rendimento' : 'Dividendo',
    }
  })
  const dividends = r() < 0.08 ? null : { data: lista }
  const sx = r()
  const sectorPE = sx < 0.2 ? null : sx < 0.27 ? 0 : sx < 0.3 ? -5 : Math.round(r() * 40 * 1e6) / 1e6
  return { overview, quote, dividends, sectorPE }
}

const CAMPOS = { price: 'Preço Atual (R$)', lpa: 'Lucro por Ação - LPA (R$)', vpa: 'Valor Patrimonial - VPA (R$)', dividend: 'Dividendo Anual (R$)', pl: 'P/L Médio do Setor' } as const

/** A página de verdade hidratada com a base no payload: o que a tela mostra. */
async function telaDeHoje(base: NonNullable<ReturnType<typeof import('../app/composables/usePrecoTetoTicker.ts').montarBaseCalculadora>>) {
  // a releitura do onMounted fica pendente: aqui só a aplicação da base do HTML
  preparar({ lado: 'client', hidratando: true, payload: { mercado: base }, api: () => new Promise(() => {}) })
  const m = await montar()
  const c = (k: keyof typeof CAMPOS) => tela.campos[CAMPOS[k]]!
  const d = tela.painel.dados as Record<string, number>
  const t = {
    price: c('price').modelValue, lpa: c('lpa').modelValue, vpa: c('vpa').modelValue, dividend: c('dividend').modelValue,
    sectorPL: c('pl').modelValue, sectorPlConta: d.sectorPL > 0,
    estimado: tela.painel.estimado, data: tela.painel.data,
    max: { price: c('price').max, lpa: c('lpa').max, vpa: c('vpa').max, dividend: c('dividend').max, pl: c('pl').max },
  }
  assert.equal(tela.painel.origem, 'mercado')
  m.desmontar()
  return t
}

test('3.000 bases sorteadas (semente fixa): a tela de hoje = a publicada, campo a campo e método a método', async () => {
  const { montarBaseCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const { computeAll } = await import('../app/utils/preco-teto.ts')
  const r = sorteio(20261217)
  const ramos = { semCotacao: 0, estimado: 0, comProvento: 0, setor: 0, lpaNegativo: 0 }
  for (let i = 0; i < 3000; i++) {
    const e = entrada(r)
    const a = contaPublicada(e.overview, e.quote, e.dividends, e.sectorPE, AGORA)
    const base = montarBaseCalculadora({ ...e, agora: AGORA })
    if (a == null) { assert.equal(base, null, `caso ${i}: sem cotação nas duas`); ramos.semCotacao++; continue }
    assert.ok(base, `caso ${i}`)
    const h = await telaDeHoje(base)
    assert.deepEqual(h, a, `caso ${i}: ${JSON.stringify(e).slice(0, 400)}`)
    const dados = (t: typeof a) => ({ price: t.price, lpa: t.lpa, vpa: t.vpa, dividend: t.dividend, sectorPL: t.sectorPlConta ? t.sectorPL : 0 })
    assert.deepEqual(computeAll(dados(h)), computeAll(dados(a)), `caso ${i}: métodos`)
    if (a.estimado) ramos.estimado++
    if (a.dividend > 0 && !a.estimado) ramos.comProvento++
    if (a.sectorPlConta) ramos.setor++
    if (Number((e.overview as any)?.data?.key_statistics?.trailing_eps) < 0) ramos.lpaNegativo++
  }
  // os ramos foram de fato exercitados
  for (const [k, v] of Object.entries(ramos)) assert.ok(v > 50, `${k}: ${v}`)
  ladoDoNuxt(null)
})
