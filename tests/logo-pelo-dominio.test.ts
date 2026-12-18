/**
 * Auditoria #62: a logo pelo próprio domínio (desligada por padrão). Lista fechada, a mesma
 * imagem byte a byte, cache longo, e falha do terceiro vira erro (o NuAssetLogo cai no tile).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CABECALHOS_DA_LOGO, ORIGEM_DAS_LOGOS, origemDasLogos, servirLogo, urlDaLogo } from '../server/logos/servir.ts'

const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>\n')
const terceiro = (status: number, corpo: Uint8Array | null, tipo = 'image/svg+xml') => {
  const pedidos: string[] = []
  const f = (async (u: string) => { pedidos.push(u); return new Response(corpo, { status, headers: { 'content-type': tipo } }) }) as unknown as typeof fetch
  return { f, pedidos }
}

test('lista fechada: só <TICKER>.svg do host da Brapi', () => {
  assert.equal(urlDaLogo('PETR4.svg'), `${ORIGEM_DAS_LOGOS}/icons/PETR4.svg`)
  assert.equal(urlDaLogo('B3SA3.svg'), `${ORIGEM_DAS_LOGOS}/icons/B3SA3.svg`)
  for (const ruim of ['petr4.svg', 'PETR4.png', '../x.svg', 'PETR4.svg?x=1', 'https:%2F%2Fevil.test%2Fa.svg', '%2E%2E.svg', 'A'.repeat(13) + '.svg', '.svg', ''])
    assert.equal(urlDaLogo(ruim), null, ruim)
  // o dublê do laboratório só em 127.0.0.1; qualquer outra origem volta para a da Brapi
  assert.equal(origemDasLogos({ APORTOU_LOGOS_ORIGEM: 'http://127.0.0.1:39870' }), 'http://127.0.0.1:39870')
  for (const o of ['https://evil.test', 'http://127.0.0.1.evil.test:80', 'http://localhost:1', 'http://127.0.0.1:1/x'])
    assert.equal(origemDasLogos({ APORTOU_LOGOS_ORIGEM: o }), ORIGEM_DAS_LOGOS, o)
})

test('a mesma imagem, byte a byte, com cache longo e CSP de caixa de areia', async () => {
  const t = terceiro(200, SVG)
  const r = await servirLogo('PETR4.svg', t.f)
  assert.equal(r.status, 200)
  assert.deepEqual(r.corpo, SVG)
  assert.deepEqual(r.headers, { ...CABECALHOS_DA_LOGO })
  assert.match(r.headers['cache-control']!, /s-maxage=604800/)
  assert.match(r.headers['content-security-policy']!, /sandbox/)
  assert.deepEqual(t.pedidos, [`${ORIGEM_DAS_LOGOS}/icons/PETR4.svg`])
})

test('falha do terceiro vira erro (o <img> cai no tile de letra) e nada inválido sai', async () => {
  assert.equal((await servirLogo('XPTO3.svg', terceiro(404, null).f)).status, 404)
  assert.equal((await servirLogo('PETR4.svg', terceiro(500, null).f)).status, 502)
  assert.equal((await servirLogo('PETR4.svg', terceiro(200, new TextEncoder().encode('<html>'), 'text/html').f)).status, 502)
  const lento = (async (_u: string, o: { signal: AbortSignal }) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(o.signal.reason)))) as unknown as typeof fetch
  assert.equal((await servirLogo('PETR4.svg', lento, ORIGEM_DAS_LOGOS, 20)).status, 504)
  const caiu = (async () => { throw new TypeError('fetch failed') }) as unknown as typeof fetch
  assert.equal((await servirLogo('PETR4.svg', caiu)).status, 504)
  for (const r of [await servirLogo('PETR4.svg', terceiro(500, null).f), await servirLogo('PETR4.svg', caiu)]) assert.equal(r.headers['cache-control'], 'no-store')
  const nada = terceiro(200, SVG)
  assert.equal((await servirLogo('../etc.svg', nada.f)).status, 404)
  assert.equal(nada.pedidos.length, 0)
})

test('desligado por padrão: o NuAssetLogo só troca a URL com a constante do build, e a rota responde 404', () => {
  const c = readFileSync(new URL('../app/components/nu/NuAssetLogo.vue', import.meta.url), 'utf8')
  assert.match(c, /typeof __APORTOU_LOGOS_PELO_DOMINIO__ !== 'undefined' && __APORTOU_LOGOS_PELO_DOMINIO__/)
  const cfg = readFileSync(new URL('../nuxt.config.ts', import.meta.url), 'utf8')
  assert.match(cfg, /__APORTOU_LOGOS_PELO_DOMINIO__: JSON\.stringify\(process\.env\.APORTOU_LOGOS_PELO_DOMINIO === '1'\)/)
})

// Revisão final do front, B7: a rota responde pelo valor do BUILD (o mesmo do NuAssetLogo), não
// pelo ambiente da função; o corpo tem teto e o tipo tem de ser exatamente image/svg+xml.
test('a rota segue o build: desligada no build, 404 mesmo com a variável ligada na função', async () => {
  const { globais } = await import('./montar-sfc.ts')
  const erros: unknown[] = []
  let pedidos = 0
  globais({
    defineEventHandler: (f: unknown) => f,
    createError: (e: { statusCode: number }) => Object.assign(new Error(String(e.statusCode)), e),
    getRouterParam: () => 'PETR4.svg', setResponseStatus: () => {}, setResponseHeader: () => {},
  })
  const antes = globalThis.fetch
  globalThis.fetch = (async () => { pedidos++; return new Response(SVG, { headers: { 'content-type': 'image/svg+xml' } }) }) as typeof fetch
  process.env.APORTOU_LOGOS_PELO_DOMINIO = '1'
  try {
    const rota = (await import('../server/routes/logo-ativo/[arquivo].get.ts')).default as unknown as (e: unknown) => Promise<unknown>
    await rota({}).catch((e) => erros.push(e))
  } finally { globalThis.fetch = antes; delete process.env.APORTOU_LOGOS_PELO_DOMINIO }
  assert.equal((erros[0] as { statusCode?: number })?.statusCode, 404)
  assert.equal(pedidos, 0, 'nem pergunta ao terceiro')
  const { divergenciasDoBuild } = await import('../server/utils/variaveis-do-build.ts')
  assert.deepEqual(divergenciasDoBuild({ APORTOU_LOGOS_PELO_DOMINIO: '1' }), ['APORTOU_LOGOS_PELO_DOMINIO: build=desligada, função="1"'])
  assert.deepEqual(divergenciasDoBuild({ APORTOU_HOME_NA_BORDA: '0' }, { APORTOU_HOME_NA_BORDA: true }), ['APORTOU_HOME_NA_BORDA: build=1, função="0"'])
  assert.deepEqual(divergenciasDoBuild({}), [], 'variável ausente na função não é divergência')
  assert.deepEqual(divergenciasDoBuild({ APORTOU_LOGOS_PELO_DOMINIO: '1' }, { APORTOU_LOGOS_PELO_DOMINIO: true }), [])
})

test('teto de tamanho (200 KB) e de tipo: maior que o teto ou tipo parecido não sai', async () => {
  const { TETO_DA_LOGO_BYTES } = await import('../server/logos/servir.ts')
  const grande = new Uint8Array(TETO_DA_LOGO_BYTES + 1)
  // com content-length (Response de Uint8Array declara) e sem ele (corpo em fluxo)
  assert.equal((await servirLogo('PETR4.svg', terceiro(200, grande).f)).status, 502)
  const fluxo = (async () => new Response(new ReadableStream({
    start(c) { for (let i = 0; i < 5; i++) c.enqueue(new Uint8Array(TETO_DA_LOGO_BYTES / 4)); c.close() },
  }), { headers: { 'content-type': 'image/svg+xml' } })) as unknown as typeof fetch
  const r = await servirLogo('PETR4.svg', fluxo)
  assert.equal(r.status, 502)
  assert.equal(r.headers['cache-control'], 'no-store')
  assert.equal((await servirLogo('PETR4.svg', terceiro(200, new Uint8Array(TETO_DA_LOGO_BYTES)).f)).status, 200, 'no teto, passa')
  assert.equal((await servirLogo('PETR4.svg', terceiro(200, SVG, 'image/svg+xml-evil').f)).status, 502)
  assert.equal((await servirLogo('PETR4.svg', terceiro(200, SVG, 'image/svg+xml; charset=utf-8').f)).status, 200)
})
