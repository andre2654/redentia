/**
 * Auditoria #72: a página da agenda do mês era a mais cara de CPU no SSR; o
 * modelo (paginaDoMes) é função pura das fontes, que mudam no máximo a cada
 * leitura (10 min no processo, uma por dia de pregão). Agora ele é guardado
 * por objeto de fontes e mês: mesma leitura → o mesmo modelo, igual ao
 * calculado na hora; leitura nova → refeito.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'

const HOJE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
const [ANO, MES] = HOJE.split('-').map(Number) as [number, number]
const NOMES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const SLUG = `${NOMES[MES - 1]}-${ANO}`
const dia = (d: number) => `${ANO}-${String(MES).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const TICKERS = ['PETR4', 'ITUB4', 'BBAS3', 'VALE3', 'TAEE11', 'MXRF11', 'HGLG11', 'BBSE3', 'CMIG4', 'ITSA4']
let leituras = 0
let valor = '0.5'
const itens = (ate: number) => Array.from({ length: 300 }, (_v, i) => {
  const d = dia(1 + (i % Math.max(1, ate)))
  return { ticker: TICKERS[i % TICKERS.length] + (i > 9 ? '' : ''), type: i % 3 ? 'Dividendo' : 'JCP', label: 'Dividendo', rate: valor, payment_date: d, last_date_prior: d, name: 'X' }
})
globais({
  useRuntimeConfig: () => ({ backendDirectBase: 'http://api.teste/api' }),
  $fetch: async (url: string) => {
    leituras++
    const hojeDia = Number(HOJE.slice(8, 10))
    if (url.includes('/dividends/recent')) return { total: 300, data: [{ date: HOJE, count: 300, items: itens(hojeDia) }] }
    return { total: 0, data: [] }
  },
})
const { responderMes } = await import('../server/utils/agenda-dividendos.ts')
const { paginaDoMes, parseMesAgenda, limparCacheAgenda, fontesDaAgenda } = await import('../app/utils/agendaDividendos.ts')

test('mesma leitura das fontes: o mesmo modelo, igual ao calculado na hora', async () => {
  limparCacheAgenda()
  const a = await responderMes(SLUG)
  assert.equal(a.status, 'ok', 'o mês corrente tem página')
  const b = await responderMes(SLUG)
  assert.equal(b.pagina, a.pagina, 'reaproveitado')
  const fontes = await fontesDaAgenda(async () => { throw new Error('não lê: está na memória') }, HOJE)
  assert.deepEqual(JSON.parse(JSON.stringify(a.pagina)), JSON.parse(JSON.stringify(paginaDoMes(fontes, parseMesAgenda(SLUG)!))))
})

test('leitura nova das fontes (valor mudou): modelo refeito, nunca o velho', async () => {
  limparCacheAgenda()
  const a = await responderMes(SLUG)
  limparCacheAgenda()
  valor = '0.75'
  const b = await responderMes(SLUG)
  assert.notEqual(b.pagina, a.pagina)
  assert.match(JSON.stringify(b.pagina), /0\.75/)
  assert.doesNotMatch(JSON.stringify(b.pagina), /"0\.5"/)
  valor = '0.5'
})

test('CPU: a 2ª montagem do mesmo mês não refaz o modelo (medida, n=20)', async () => {
  limparCacheAgenda()
  await responderMes(SLUG)
  const fontes = await fontesDaAgenda(async () => { throw new Error('x') }, HOJE)
  const alvo = parseMesAgenda(SLUG)!
  const t = (f: () => unknown) => { const ts: number[] = []; for (let i = 0; i < 20; i++) { const t0 = performance.now(); f(); ts.push(performance.now() - t0) } return ts.sort((x, y) => x - y)[10]! }
  const naHora = t(() => paginaDoMes(fontes, alvo))
  let guardado = 0
  const { paginaDoMesGuardada } = await import('../server/utils/agenda-dividendos.ts')
  guardado = t(() => paginaDoMesGuardada(fontes, alvo))
  console.log(`# modelo do mês (300 proventos): na hora ${naHora.toFixed(3)} ms, guardado ${guardado.toFixed(4)} ms (mediana de 20)`)
  assert.ok(guardado < naHora)
})
