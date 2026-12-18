/**
 * Auditoria #54: home do visitante na borda, DESLIGADA por padrão
 * (APORTOU_HOME_NA_BORDA=1 no build liga). Aqui as decisões puras; a prova de
 * borda (emulador, sessão → anônimo → sessão em todas as ordens) e o
 * .vercel/output/config.json estão no registro da leva.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'

globais({ defineEventHandler: (f: unknown) => f, parseCookies: () => ({}), setResponseHeader: () => {}, useRuntimeConfig: () => ({}) })
const { cacheControlDaRequisicao, apagarSessaoNoIsrDaHome } = await import('../server/middleware/cache-sessao.ts')
const { ROTAS_DA_SESSAO_NA_HOME, semCookiesDeSessao, HOME_NA_BORDA } = await import('../server/utils/home-na-borda.ts')

const sessao = { 'nu:token': 'abc' }
const nome = { 'nu:name': 'Ana' }

test('desligada (padrão): a home não muda de política no middleware nem tem cookie apagado', () => {
  assert.equal(HOME_NA_BORDA, process.env.APORTOU_HOME_NA_BORDA === '1')
  for (const c of [{}, sessao, nome]) assert.equal(cacheControlDaRequisicao('/', c, false), null, 'segue a routeRule private, no-store')
  const h = { cookie: 'nu:token=abc; x=1', 'x-now-route-matches': '1' }
  assert.equal(apagarSessaoNoIsrDaHome('/', h, false), false)
  assert.equal(h.cookie, 'nu:token=abc; x=1')
})

test('ligada: anônimo público 10 min; qualquer cookie de sessão → private, no-store', () => {
  assert.equal(cacheControlDaRequisicao('/', {}, true), 'public, s-maxage=600, stale-while-revalidate=3600')
  assert.equal(cacheControlDaRequisicao('/?converse=1', {}, true), 'public, s-maxage=600, stale-while-revalidate=3600')
  assert.equal(cacheControlDaRequisicao('/', sessao, true), 'private, no-store')
  assert.equal(cacheControlDaRequisicao('/', nome, true), 'private, no-store')
  // as outras rotas não mudam
  assert.equal(cacheControlDaRequisicao('/glossario', {}, true), cacheControlDaRequisicao('/glossario', {}, false))
  assert.equal(cacheControlDaRequisicao('/carteira', sessao, true), null)
})

test('ligada, caminho do ISR (x-now-route-matches): o render nunca vê nu:token nem nu:name; o resto do cookie fica', () => {
  const h: Record<string, string> = { cookie: 'redentia_consent=1.granted; nu:token=abc; nu:name=Ana; _ga=1', 'x-now-route-matches': 'x' }
  assert.equal(apagarSessaoNoIsrDaHome('/', h, true), true)
  assert.equal(h.cookie, 'redentia_consent=1.granted; _ga=1')
  const fora: Record<string, string> = { cookie: 'nu:token=abc' } // sem o sinal do ISR: rota da sessão, não mexe
  assert.equal(apagarSessaoNoIsrDaHome('/', fora, true), false)
  assert.equal(fora.cookie, 'nu:token=abc')
  const outra: Record<string, string> = { cookie: 'nu:token=abc', 'x-now-route-matches': 'x' }
  assert.equal(apagarSessaoNoIsrDaHome('/glossario', outra, true), false)
  assert.equal(semCookiesDeSessao('nu:tokenx=1; nu:token=; a=b'), 'nu:tokenx=1; a=b')
})

test('as rotas da Vercel: uma por cookie de sessão, só para /, para a função e seguindo', () => {
  assert.deepEqual(ROTAS_DA_SESSAO_NA_HOME, [
    { src: '^/$', has: [{ type: 'cookie', key: 'nu:token' }], dest: '/__fallback', continue: true },
    { src: '^/$', has: [{ type: 'cookie', key: 'nu:name' }], dest: '/__fallback', continue: true },
  ])
})
