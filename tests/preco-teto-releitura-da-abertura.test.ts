/**
 * Revisão da leva 2a, P1: o número da Preço Teto geral vem no HTML, que pode
 * ter a idade da borda. Depois de hidratar, o cliente relê a base uma vez
 * (como a página publicada lia a cada visita) e só troca os números se ela
 * mudou; edição, outra consulta ou saída descartam a releitura.
 *
 * Revisão da leva 2b, A1/A8: o HTML só vai para a borda com a base completa;
 * a releitura só o troca por outra base completa e não mais velha, e nunca
 * depois de a pessoa entrar num campo dos valores. Testes de comportamento: a
 * página montada (tests/preco-teto-pagina-montada.ts) com as funções de base
 * de verdade e só o `$fetch` dublê, rota por rota.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { esperar, ladoDoNuxt, montar, preparar, tela, composable } from './preco-teto-pagina-montada.ts'

const fx = JSON.parse(readFileSync(new URL('./fixtures/preco-teto-calculadora-ITUB4.json', import.meta.url), 'utf8'))
const AGORA = Date.parse('2026-12-17T15:00:00-03:00')

test('mesmaBaseDaCalculadora: iguais com os mesmos dados; qualquer número, data ou estimado diferente muda', async () => {
  const { montarBaseCalculadora, mesmaBaseDaCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const a = montarBaseCalculadora({ overview: fx.overview, quote: fx.quote, dividends: fx.dividends, sectorPE: 9.876, agora: AGORA })!
  const b = montarBaseCalculadora({ overview: fx.overview, quote: fx.quote, dividends: fx.dividends, sectorPE: 9.876, agora: AGORA })!
  assert.equal(mesmaBaseDaCalculadora(a, b), true)
  const outraCotacao = montarBaseCalculadora({ overview: fx.overview, quote: { data: { ...fx.quote.data, market_price: 38.5 } }, dividends: fx.dividends, sectorPE: 9.876, agora: AGORA })!
  assert.equal(mesmaBaseDaCalculadora(a, outraCotacao), false)
  // diferença só no bruto (mesmo arredondado) também conta: os tetos dos controles mudam
  assert.equal(mesmaBaseDaCalculadora(a, { ...a, brutos: { ...a.brutos, lpa: a.brutos.lpa + 0.0001 } }), false)
  assert.equal(mesmaBaseDaCalculadora(a, { ...a, data: '2026-12-16' }), false)
  assert.equal(mesmaBaseDaCalculadora(a, { ...a, estimado: !a.estimado }), false)
})


const SETORES = { data: [{ name: 'Financial Services', slug: 'financial-services' }] }
const SETOR = { aggregates: { avg_trailing_pe: 9.1 } }
type Api = Record<string, unknown>
function api(muda: Api = {}): Api {
  return {
    '/api/backend/fundamentals/ITUB4/overview': fx.overview,
    '/api/backend/tickers/ITUB4': fx.quote,
    '/api/backend/dividends/ITUB4': fx.dividends,
    '/api/backend/sectors': SETORES,
    '/api/backend/sectors/financial-services/tickers?limit=200': SETOR,
    ...muda,
  }
}
const FALHA = Symbol('429')
function rotas(mapa: Api, portao?: Promise<unknown>) {
  return async (url: string) => {
    if (portao) await portao
    const r = mapa[url]
    if (r === FALHA) throw Object.assign(new Error('429'), { statusCode: 429 })
    if (r === undefined) throw Object.assign(new Error('404'), { statusCode: 404 })
    return r
  }
}
/** a base completa que o servidor pôs no HTML (a mesma conta, com tudo respondendo) */
async function doHtml() {
  preparar({ lado: 'client', hidratando: true, fetch: rotas(api()) })
  const { base, completa } = await composable.baseDaCalculadoraComCompletude('/api/backend', 'ITUB4')
  assert.ok(base && completa)
  return base
}
const numeros = () => {
  const d = tela.painel.dados as Record<string, number>
  return JSON.stringify([d.price, d.lpa, d.vpa, d.dividend, d.sectorPL, tela.painel.estimado, tela.painel.data, tela.painel.origem])
}

async function releitura(mapa: Api, antesDeSoltar?: (m: Awaited<ReturnType<typeof montar>>) => void) {
  const html = await doHtml()
  let soltar!: () => void
  const portao = new Promise<void>(r => { soltar = r })
  const { chamadas } = preparar({ lado: 'client', hidratando: true, payload: { mercado: html }, fetch: rotas(mapa, portao) })
  const m = await montar()
  const antes = numeros()
  antesDeSoltar?.(m)
  soltar()
  for (let i = 0; i < 5; i++) await esperar()
  const depois = numeros()
  m.desmontar()
  ladoDoNuxt(null)
  return { antes, depois, chamadas, html }
}

for (const [qual, url] of [
  ['fundamentos (overview)', '/api/backend/fundamentals/ITUB4/overview'],
  ['proventos', '/api/backend/dividends/ITUB4'],
  ['média do setor', '/api/backend/sectors/financial-services/tickers?limit=200'],
  ['cotação', '/api/backend/tickers/ITUB4'],
] as const) {
  test(`releitura com ${qual} falhando no cliente (429): a tela fica como veio do servidor`, async () => {
    const outraCotacao = { data: { ...fx.quote.data, market_price: 39.9 } }
    const { antes, depois, chamadas } = await releitura(api({ [url]: FALHA, ...(url.includes('tickers/ITUB4') ? {} : { '/api/backend/tickers/ITUB4': outraCotacao }) }))
    assert.ok(chamadas.urls.includes(url), 'a leitura foi feita')
    assert.match(antes, /"mercado"/)
    assert.equal(depois, antes)
  })
}

test('releitura completa e diferente (cotação nova do mesmo dia): troca', async () => {
  const { antes, depois } = await releitura(api({ '/api/backend/tickers/ITUB4': { data: { ...fx.quote.data, market_price: 39.9 } } }))
  assert.notEqual(depois, antes)
  assert.equal((tela.painel.dados as { price: number }).price, 39.9)
})

test('releitura completa mas mais velha que a do HTML (cotação de ontem): descartada', async () => {
  const { antes, depois } = await releitura(api({ '/api/backend/tickers/ITUB4': { data: { ...fx.quote.data, market_price: 37.1, price_date: '2026-12-16' } } }))
  assert.equal(depois, antes)
})

test('pessoa entrou num campo dos valores antes de a releitura chegar: nada é aplicado (A8)', async () => {
  const { antes, depois } = await releitura(
    api({ '/api/backend/tickers/ITUB4': { data: { ...fx.quote.data, market_price: 39.9 } } }),
    (m) => m.disparar('pt__dados', 'focusin'),
  )
  assert.equal(depois, antes)
})
