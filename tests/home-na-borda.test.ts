/**
 * Auditoria #54: home do visitante na borda, DESLIGADA por padrão
 * (APORTOU_HOME_NA_BORDA=1 no build liga).
 *
 * Revisão final (M3, B4): o teste prova a garantia, não o formato. As rotas saem do gerador
 * de verdade do Nitro (preset da Vercel, `generateBuildConfig`) com a routeRule e as rotas que o
 * nuxt.config usa; um emulador da borda (tests/borda-vercel.ts) roteia cada pedido; o
 * middleware de verdade decide cabeçalhos e apaga a sessão no caminho do ISR. Visitas com o
 * cookie de nome `nu:token` de verdade, `nu:name`, anônimo, `?gclid=` e `?recado=1`, em todas
 * as ordens de 4 visitas. Controles negativos: as rotas de sessão depois do ISR e o ISR sem
 * `allowQuery` têm de ser apanhados.
 */
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globais } from './montar-sfc.ts'
import { rotear, type Rota, type ConfigDePrerender } from './borda-vercel.ts'

const UTILS_VERCEL = new URL('../node_modules/nitropack/dist/presets/vercel/utils.mjs', import.meta.url).href
registerHooks({
  load(url, contexto, proximo) {
    const r = proximo(url, contexto)
    if (url !== UTILS_VERCEL) return r
    // a função que monta o config.json é interna ao módulo: exporta para o teste
    return { format: 'module', source: String(r.source) + '\nexport { generateBuildConfig }\n', shortCircuit: true }
  },
})

// o que o build NÃO grava: as variáveis de runtime dizem "ligada"; o servidor não pode obedecer
process.env.APORTOU_HOME_NA_BORDA = '1'
process.env.NUXT_HOME_NA_BORDA = '1'
let cabecalhoDoHandler: string | undefined
globais({
  defineEventHandler: (f: unknown) => f,
  parseCookies: (e: { cookies: Record<string, string> }) => e.cookies,
  setResponseHeader: (_e: unknown, _k: string, v: string) => { cabecalhoDoHandler = v },
  useRuntimeConfig: () => ({ homeNaBorda: true }),
})
const middleware = await import('../server/middleware/cache-sessao.ts')
const { cacheControlDaRequisicao, apagarSessaoNoIsrDaHome } = middleware
const handler = middleware.default as unknown as (e: unknown) => void
const borda = await import('../server/utils/home-na-borda.ts')
const { ROTAS_DA_HOME_FORA_DO_ISR, semCookiesDeSessao, HOME_NA_BORDA, homeNaBordaNoBuild, regraDaHome, HOME_PUBLICA } = borda
const { generateBuildConfig } = await import(UTILS_VERCEL) as unknown as { generateBuildConfig: (n: unknown, o11: unknown[]) => { routes: Rota[] } }

const sessao = { 'nu:token': 'abc' }
const nome = { 'nu:name': 'Ana' }

test('desligada (padrão): a home não muda de política no middleware nem tem cookie apagado', () => {
  for (const c of [{}, sessao, nome]) assert.equal(cacheControlDaRequisicao('/', c, false), null, 'segue a routeRule private, no-store')
  const h = { cookie: 'nu:token=abc; x=1', 'x-now-route-matches': '1' }
  assert.equal(apagarSessaoNoIsrDaHome('/', h, false), false)
  assert.equal(h.cookie, 'nu:token=abc; x=1')
  assert.deepEqual(regraDaHome(false), { headers: { 'cache-control': 'private, no-store' } }, 'a mesma routeRule de antes')
})

test('uma fonte só (B4): o servidor usa o valor do build, não a variável de runtime', () => {
  assert.equal(homeNaBordaNoBuild({ APORTOU_HOME_NA_BORDA: '1' }), true)
  assert.equal(homeNaBordaNoBuild({}), false)
  // fora do bundle não há valor de build: desligada, mesmo com as duas variáveis do ambiente em 1
  assert.equal(HOME_NA_BORDA, false)
  cabecalhoDoHandler = undefined
  const headers: Record<string, string> = { cookie: 'nu:token=abc', 'x-now-route-matches': '__isr_route=%2F' }
  handler({ path: '/', node: { req: { headers } }, cookies: { 'nu:token': 'abc' } })
  assert.equal(cabecalhoDoHandler, undefined, 'runtimeConfig/NUXT_HOME_NA_BORDA não ligam o middleware')
  assert.equal(headers.cookie, 'nu:token=abc')
})

test('ligada: anônimo público 10 min; sessão ou ?recado= → private, no-store', () => {
  assert.equal(cacheControlDaRequisicao('/', {}, true), HOME_PUBLICA)
  assert.equal(cacheControlDaRequisicao('/?gclid=1', {}, true), HOME_PUBLICA)
  assert.equal(cacheControlDaRequisicao('/?recado=1', {}, true), 'private, no-store')
  assert.equal(cacheControlDaRequisicao('/', sessao, true), 'private, no-store')
  assert.equal(cacheControlDaRequisicao('/', nome, true), 'private, no-store')
  assert.equal(cacheControlDaRequisicao('/glossario', {}, true), cacheControlDaRequisicao('/glossario', {}, false))
  assert.equal(cacheControlDaRequisicao('/carteira', sessao, true), null)
})

test('ligada, caminho do ISR (x-now-route-matches): o render nunca vê nu:token nem nu:name; o resto do cookie fica', () => {
  const h: Record<string, string> = { cookie: 'redentia_consent=1.granted; nu:token=abc; nu:name=Ana; _ga=1', 'x-now-route-matches': 'x' }
  assert.equal(apagarSessaoNoIsrDaHome('/', h, true), true)
  assert.equal(h.cookie, 'redentia_consent=1.granted; _ga=1')
  const fora: Record<string, string> = { cookie: 'nu:token=abc' }
  assert.equal(apagarSessaoNoIsrDaHome('/', fora, true), false)
  assert.equal(fora.cookie, 'nu:token=abc')
  const outra: Record<string, string> = { cookie: 'nu:token=abc', 'x-now-route-matches': 'x' }
  assert.equal(apagarSessaoNoIsrDaHome('/glossario', outra, true), false)
  assert.equal(semCookiesDeSessao('nu:tokenx=1; nu:token=; a=b'), 'nu:tokenx=1; a=b')
})

// ————— a garantia, na borda emulada —————

/** O config.json que o preset da Vercel do Nitro gera com a home ligada (mesma regra e mesmas rotas do nuxt.config). */
function rotasGeradas(rotasDoDono: Rota[] = ROTAS_DA_HOME_FORA_DO_ISR as Rota[], regra = regraDaHome(true)): Rota[] {
  const nitro = {
    options: {
      routeRules: {
        '/': regra,
        '/**': { headers: { 'x-frame-options': 'SAMEORIGIN' } },
        '/glossario/**': { headers: { 'cache-control': 'public, s-maxage=86400' } },
      },
      vercel: { config: { routes: rotasDoDono } },
      publicAssets: [{ baseURL: '/_nuxt', maxAge: 31536000 }],
      baseURL: '/',
      static: false,
      preset: 'vercel',
    },
    _prerenderedRoutes: [],
  }
  return generateBuildConfig(nitro, []).routes
}

type Visitante = { nome: string; cookies: Record<string, string>; consulta: string; marca: string | null; recado: boolean }
const VISITANTES: Visitante[] = [
  { nome: 'S', cookies: { 'nu:token': 'tok-S-123' }, consulta: '', marca: 'tok-S-123', recado: false },
  { nome: 'N', cookies: { 'nu:name': 'Ana' }, consulta: '', marca: 'Ana', recado: false },
  { nome: 'A', cookies: { redentia_consent: '1.granted' }, consulta: '', marca: null, recado: false },
  { nome: 'G1', cookies: {}, consulta: 'gclid=1', marca: null, recado: false },
  { nome: 'G2', cookies: {}, consulta: 'gclid=2&utm_source=x', marca: null, recado: false },
  { nome: 'R', cookies: {}, consulta: 'recado=1', marca: null, recado: true },
  { nome: 'SR', cookies: { 'nu:token': 'tok-SR-9' }, consulta: 'recado=1', marca: 'tok-SR-9', recado: true },
]
const cookieHeader = (c: Record<string, string>) => Object.entries(c).map(([k, v]) => `${k}=${v}`).join('; ')

/** O SSR da home, reduzido ao que importa: quem ele viu (sessão) e se viu o ?recado=1 (o layout). */
function render(caminho: string, consulta: string, cookieDoPedido: string) {
  const cookies = Object.fromEntries(cookieDoPedido.split(';').map(s => s.trim()).filter(Boolean).map(s => [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)]))
  const quem = cookies['nu:token'] || cookies['nu:name'] || ''
  const recado = new URLSearchParams(consulta).get('recado') === '1'
  return { html: `sessao=${quem};recado=${recado ? 1 : 0}`, cc: cacheControlDaRequisicao(caminho + (consulta ? `?${consulta}` : ''), cookies, true) }
}

/** Roda uma sequência de visitas numa borda nova; devolve as violações da garantia. */
function percorrer(rotas: Rota[], prerenders: Record<string, ConfigDePrerender>, ordem: Visitante[]) {
  const isr = new Map<string, string>()
  const cdn = new Map<string, string>() // cache da função por URL, cego a cookie
  const violacoes: string[] = []
  for (const v of ordem) {
    const d = rotear(rotas, prerenders, { caminho: '/', consulta: v.consulta, cookies: v.cookies })
    let html: string
    if (d.tipo === 'isr') {
      const guardada = isr.get(d.chave)
      if (guardada) html = guardada
      else {
        const h: Record<string, string> = { cookie: cookieHeader(v.cookies), 'x-now-route-matches': `__isr_route=${encodeURIComponent(d.urlDoRender)}` }
        apagarSessaoNoIsrDaHome(d.urlDoRender, h, true)
        html = render(d.urlDoRender, '', h.cookie ?? '').html
        isr.set(d.chave, html)
      }
    } else {
      const url = '/' + (v.consulta ? `?${v.consulta}` : '')
      const guardada = cdn.get(url)
      if (guardada) html = guardada
      else {
        const r = render('/', v.consulta, cookieHeader(v.cookies))
        html = r.html
        if (r.cc && /s-maxage=[1-9]/.test(r.cc) && !/private|no-store/.test(r.cc)) cdn.set(url, html)
      }
    }
    const esperado = `sessao=${v.marca ?? ''};recado=${v.recado ? 1 : 0}`
    if (html !== esperado) violacoes.push(`${ordem.map(x => x.nome).join('→')}: ${v.nome} recebeu ${html} (${d.tipo})`)
  }
  return { violacoes, entradasIsr: isr.size }
}

function todasAsOrdens(n: number): Visitante[][] {
  let seqs: Visitante[][] = [[]]
  for (let i = 0; i < n; i++) seqs = seqs.flatMap(s => VISITANTES.map(v => [...s, v]))
  return seqs
}

const PRERENDERS = { '/index-isr': regraDaHome(true).isr as ConfigDePrerender }

test('config.json gerado pelo Nitro: as rotas de sessão e de ?recado= vêm antes do ISR de /', () => {
  const rotas = rotasGeradas()
  const isr = rotas.findIndex(r => r.dest?.startsWith('/index-isr'))
  assert.ok(isr >= 0, 'há a rota do ISR de /')
  for (const fora of ROTAS_DA_HOME_FORA_DO_ISR) {
    const i = rotas.findIndex(r => JSON.stringify(r.has) === JSON.stringify(fora.has))
    assert.ok(i >= 0 && i < isr, `${JSON.stringify(fora.has)} antes do ISR (${i} < ${isr})`)
  }
  assert.ok(rotas.some(r => r.has?.some(h => h.type === 'cookie' && h.key === 'nu:token')), 'o nome do cookie é nu:token, com os dois-pontos')
})

test('em todas as ordens de 4 visitas (2.401): sessão nunca recebe a home guardada, anônimo nunca vê sessão, ?recado=1 sai do servidor com o recado, uma entrada de ISR', () => {
  const rotas = rotasGeradas()
  const ordens = todasAsOrdens(4)
  assert.equal(ordens.length, 7 ** 4)
  let entradasMax = 0
  for (const ordem of ordens) {
    const { violacoes, entradasIsr } = percorrer(rotas, PRERENDERS, ordem)
    assert.deepEqual(violacoes, [])
    entradasMax = Math.max(entradasMax, entradasIsr)
  }
  assert.equal(entradasMax, 1, 'gclid e utm não separam entradas do ISR')
})

test('controle negativo: com as rotas de sessão DEPOIS do ISR, a garantia cai (o teste apanha)', () => {
  const certas = rotasGeradas()
  const isr = certas.findIndex(r => r.dest?.startsWith('/index-isr'))
  const fora = certas.filter(r => r.has)
  const quebradas = certas.filter(r => !r.has)
  quebradas.splice(quebradas.findIndex(r => r.dest?.startsWith('/index-isr')) + 1, 0, ...fora)
  assert.ok(isr >= 0)
  const violacoes = todasAsOrdens(2).flatMap(o => percorrer(quebradas, PRERENDERS, o).violacoes)
  assert.ok(violacoes.some(v => /: S recebeu sessao=;/.test(v)), 'quem tem nu:token recebeu a home anônima')
  assert.ok(violacoes.some(v => /: R recebeu sessao=;recado=0/.test(v)), '?recado=1 saiu do ISR sem o recado')
})

test('controle negativo: sem allowQuery, cada gclid vira uma entrada (e um render) do ISR', () => {
  const semAllow = { isr: { expiration: 600 } }
  const rotas = rotasGeradas(ROTAS_DA_HOME_FORA_DO_ISR as Rota[], semAllow as ReturnType<typeof regraDaHome>)
  const { entradasIsr } = percorrer(rotas, { '/index-isr': semAllow.isr }, [VISITANTES[2]!, VISITANTES[3]!, VISITANTES[4]!])
  assert.equal(entradasIsr, 3)
})
