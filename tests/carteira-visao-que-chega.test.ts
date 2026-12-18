/**
 * A visão da Carteira que chega depois do saldo (auditoria 17/12/2026, #6/#93):
 * cada ramo do contrato de `GET /me/carteira/visao?pendente=1`.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { esperarAVisao, ESPERAS_DA_VISAO, type RespostaDaVisao, type VisaoComMarca } from '../app/utils/esperaDaVisao.ts'

const visao = (patrimonio: number, desatualizada?: boolean, geradoEm = '2026-12-17T09:30:00-03:00') =>
  ({ patrimonio, geradoEm, ...(desatualizada ? { desatualizada: true } : {}) }) as unknown as VisaoComMarca

function bancada(respostas: Array<RespostaDaVisao | Error>, opcoes: { oculta?: boolean } = {}) {
  const pedidos: number[] = []
  const sonos: number[] = []
  const chegadas: Array<{ patrimonio: number; atual: boolean }> = []
  let oculta = opcoes.oculta ?? false
  let voltar: (() => void) | null = null
  const controle = new AbortController()
  const p = esperarAVisao({
    sinal: controle.signal,
    buscar: async () => {
      pedidos.push(pedidos.length)
      const r = respostas.shift() ?? { status: 202 }
      if (r instanceof Error) throw r
      return r
    },
    aoChegar: (v, atual) => chegadas.push({ patrimonio: v.patrimonio, atual }),
    dormir: async (ms) => { sonos.push(ms) },
    visivel: () => oculta ? new Promise<void>((r) => { voltar = r }) : Promise.resolve(),
  })
  return {
    p, pedidos, sonos, chegadas, controle,
    mostrar: () => { oculta = false; voltar?.() },
    ocultar: () => { oculta = true },
  }
}
const tique = () => new Promise((r) => setTimeout(r, 0))

test('pendente → 202 → 202 → 200: a visão atual entra e a espera acaba, com espera crescente', async () => {
  const b = bancada([{ status: 202 }, { status: 202 }, { status: 200, visao: visao(1000) }])
  assert.equal(await b.p, 'atual')
  assert.equal(b.pedidos.length, 3)
  assert.deepEqual(b.sonos, ESPERAS_DA_VISAO.slice(0, 2))
  assert.deepEqual(b.chegadas, [{ patrimonio: 1000, atual: true }])
})

test('desatualizada → atual: entra marcada, continua pedindo e troca pela atual', async () => {
  const b = bancada([{ status: 200, visao: visao(990, true) }, { status: 200, visao: visao(990, true) }, { status: 200, visao: visao(1000) }])
  assert.equal(await b.p, 'atual')
  assert.deepEqual(b.chegadas, [
    { patrimonio: 990, atual: false }, { patrimonio: 990, atual: false }, { patrimonio: 1000, atual: true },
  ])
})

test('503, 429, 5xx e rede da visão não viram erro: espera e tenta de novo', async () => {
  const b = bancada([{ status: 503 }, { status: 429 }, new Error('rede'), { status: 500 }, { status: 200, visao: visao(1) }])
  assert.equal(await b.p, 'atual')
  assert.equal(b.pedidos.length, 5)
})

test('flag desligada (404 visao_desligada): para na hora', async () => {
  const b = bancada([{ status: 404, desligada: true }])
  assert.equal(await b.p, 'desligada')
  assert.equal(b.pedidos.length, 1)
})

test('401 no meio da espera (sessão expirou): para na hora, sem repetir até o teto (revisão da leva 2a, B9)', async () => {
  const b = bancada([{ status: 202 }, { status: 401 }, { status: 200, visao: visao(1) }])
  assert.equal(await b.p, 'desistiu')
  assert.equal(b.pedidos.length, 2)
  assert.deepEqual(b.chegadas, [])
})

test('teto de tentativas: desiste sem pedir mais do que o teto', async () => {
  const b = bancada(Array.from({ length: 50 }, () => ({ status: 202 })))
  assert.equal(await b.p, 'desistiu')
  assert.equal(b.pedidos.length, 14)
  // nunca mais rápido do que a sequência, nunca mais de 30 s entre pedidos
  assert.ok(b.sonos.every((ms, i) => ms === ESPERAS_DA_VISAO[Math.min(i, ESPERAS_DA_VISAO.length - 1)]))
})

test('teto de tempo: desiste quando o relógio passa do teto', async () => {
  let t = 0
  const controle = new AbortController()
  let pedidos = 0
  const fim = await esperarAVisao({
    sinal: controle.signal, agora: () => t, tetoDeTempoMs: 60_000,
    buscar: async () => { pedidos++; return { status: 202 } },
    aoChegar: () => {}, dormir: async (ms) => { t += ms }, visivel: async () => {},
  })
  assert.equal(fim, 'desistiu')
  assert.ok(pedidos <= 9 && t <= 60_000 + 30_000, `${pedidos} pedidos, ${t} ms`)
})

test('aba oculta: nenhum pedido até a aba voltar', async () => {
  const b = bancada([{ status: 200, visao: visao(7) }], { oculta: true })
  await tique(); await tique()
  assert.equal(b.pedidos.length, 0)
  b.mostrar()
  assert.equal(await b.p, 'atual')
  assert.equal(b.pedidos.length, 1)
})

test('saída da página: cancela e não pede mais', async () => {
  const b = bancada([{ status: 202 }], { oculta: true })
  await tique()
  b.controle.abort()
  b.mostrar()
  assert.equal(await b.p, 'cancelada')
  assert.equal(b.pedidos.length, 0)
})

test('a abertura pede ?pendente=1, a visão pendente não cai nas nove leituras e o topo é o patrimônio da abertura', () => {
  const src = readFileSync(new URL('../app/composables/useCarteira.ts', import.meta.url), 'utf8')
  assert.match(src, /me\/carteira\/\$\{pagina\}\$\{pagina === 'abertura' \? '\?pendente=1' : ''\}/)
  const pend = src.indexOf('if (ab?.visaoPendente) return')
  const nove = src.indexOf('homeFetchPortfolio(base, headers),\n    homeFetchToday')
  assert.ok(pend > 0 && pend < nove, 'a visão pendente volta antes das nove leituras')
  assert.match(src, /const totalValue = !visao && ab\.patrimonio != null && ab\.patrimonio > 0 \? ab\.patrimonio : portfolioTotalValue/)
  // 503/429 da abertura continuam erro (tela "Tentar de novo"); só 404/405 (servidor antigo) vão ao caminho legado
  assert.match(src, /if \(status === 404 \|\| status === 405\) return null\n\s+throw e/)
})

test('abertura válida sem visão e sem visaoPendente: só proventos a caminho e score, nunca as nove leituras (auditoria #13)', () => {
  const src = readFileSync(new URL('../app/composables/useCarteira.ts', import.meta.url), 'utf8')
  const bloco = src.slice(src.indexOf('  if (ab) {\n    const [upcomingR, scoreR]'), src.indexOf('homeFetchPortfolio(base, headers),\n    homeFetchToday'))
  assert.match(bloco, /carteiraFetchUpcomingDividends\(base, 180\),\n\s+acaoFetchScoreRanking\(base\),\n\s+\]\)\n\s+return montarCarteira\(ab, ok\(upcomingR\), ok\(scoreR\)\?\.data \?\? null\)/)
  assert.doesNotMatch(bloco, /homeFetch(Portfolio|Today|EquityCurve|Income|Macro)|carteiraFetchTrades|acaoFetchIbovPrices/)
})

test('corpo sem a forma da visão (proxy, 200 de erro) não monta a tela nova', async () => {
  const { pareceVisao } = await import('../app/utils/carteiraVisao.ts')
  assert.equal(pareceVisao({ data: [], marcador: 'x' }), false)
  assert.equal(pareceVisao({ pendente: true }), false)
  assert.equal(pareceVisao(null), false)
  assert.equal(pareceVisao({ patrimonio: 1, posicoes: [], conexoes: [], avisos: { itens: [] } }), true)
  for (const arq of ['useCarteiraVisao.ts', 'useVisaoQueChega.ts', 'useCarteira.ts']) {
    assert.match(readFileSync(new URL('../app/composables/' + arq, import.meta.url), 'utf8'), /pareceVisao\(/, arq)
  }
})
