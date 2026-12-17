/**
 * Página do ativo em um estágio de chamadas no SSR (auditoria 17/12/2026, N6), sem abrir a porta
 * para robôs: ticker inventado com forma da B3 continua custando 1 pedido (o perfil, que dá 404).
 * As leituras independentes só começam junto com o perfil quando o ticker está no universo que o
 * sitemap de ativos declara (server/utils/universo-de-ativos.ts).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { globais } from './montar-sfc.ts'
import * as servicos from '../app/services/acao.ts'
import { symbolShape } from '../app/utils/tickerClass.ts'
import { tickerNoUniverso, tickersDoSitemapDeAtivos } from '../server/utils/universo-de-ativos.ts'

// O conteúdo editorial usa import.meta.glob (Vite). Aqui basta um mapa vazio: o teste só olha as chamadas.
registerHooks({
  resolve(especificador, contexto, proximo) {
    if (especificador === '~/content/asset-editorials')
      return { url: 'data:text/javascript,export const ASSET_EDITORIALS = {}', shortCircuit: true }
    return proximo(especificador, contexto)
  },
})

type Erro = Error & { statusCode?: number }
const createError = (o: { statusCode: number, statusMessage: string }) => Object.assign(new Error(o.statusMessage), o) as Erro

/** $fetch falso: o perfil espera `soltarPerfil()`; o resto responde vazio na hora. */
function bancada(statusDoPerfil: number) {
  const chamadas: string[] = []
  let soltarPerfil!: () => void
  const perfilSolto = new Promise<void>((r) => { soltarPerfil = r })
  globais(servicos, {
    symbolShape,
    createError,
    $fetch: async (url: string) => {
      chamadas.push(url)
      if (/\/tickers\/[A-Z0-9]+$/.test(url)) {
        await perfilSolto
        throw Object.assign(new Error('perfil'), { statusCode: statusDoPerfil })
      }
      return { data: [] }
    },
  })
  return { chamadas, soltarPerfil }
}

const tique = () => new Promise((r) => setTimeout(r, 0))

test('o universo vem do sitemap de ativos da semente', () => {
  const xml = '<urlset><url><loc>https://aportou.com.br/asset/PETR4</loc></url><url><loc>https://aportou.com.br/asset/B3SA3</loc></url>'
    + '<url><loc>https://aportou.com.br/dividendos/ITUB4</loc></url></urlset>'
  assert.deepEqual([...tickersDoSitemapDeAtivos(xml)].sort(), ['B3SA3', 'PETR4'])
  for (const t of ['PETR4', 'ITUB4', 'HGLG11', 'BOVA11', 'petr4']) assert.equal(tickerNoUniverso(t), true, t)
  for (const t of ['ZZZZ3', 'XPTO11', '']) assert.equal(tickerNoUniverso(t), false, t)
})

test('/asset/ZZZZ3 (forma da B3, fora do universo) custa 1 pedido e continua 404', async () => {
  const { loadAcao } = await import('../app/composables/useAcao.ts')
  const { chamadas, soltarPerfil } = bancada(404)
  const conhecido = tickerNoUniverso('ZZZZ3')
  assert.equal(conhecido, false)
  const carga = loadAcao('http://api', 'ZZZZ3', false, conhecido)
  await tique()
  assert.deepEqual(chamadas, ['http://api/tickers/ZZZZ3'])
  soltarPerfil()
  await assert.rejects(carga, (e: Erro) => e.statusCode === 404)
  assert.deepEqual(chamadas, ['http://api/tickers/ZZZZ3'])
})

test('/asset/PETR4 (no universo) começa todas as leituras junto com o perfil: um estágio', async () => {
  const { loadAcao } = await import('../app/composables/useAcao.ts')
  const { chamadas, soltarPerfil } = bancada(404)
  const conhecido = tickerNoUniverso('PETR4')
  assert.equal(conhecido, true)
  const carga = loadAcao('http://api', 'PETR4', false, conhecido)
  await tique()
  // o perfil ainda não respondeu e as 10 leituras independentes + a cadeia (ação de final 3–8) já saíram
  const semQuery = chamadas.map(u => u.split('?')[0])
  assert.ok(semQuery.includes('http://api/tickers/PETR4'))
  for (const trecho of ['/PETR4/prices', '/ibov', '/fundamentals/PETR4/overview', '/dividends/PETR4', '/news', '/api/dividendos-pagador/PETR4', 'supply'])
    assert.ok(chamadas.some(u => u.toLowerCase().includes(trecho.toLowerCase())), `${trecho} em ${chamadas.join(', ')}`)
  assert.equal(chamadas.length, 12, chamadas.join('\n'))
  // as regras do perfil não mudam: 404 continua 404, sem rejeição solta das leituras adiantadas
  soltarPerfil()
  await assert.rejects(carga, (e: Erro) => e.statusCode === 404)
})

test('sem o universo (navegação no navegador) o ativo conhecido segue com o perfil primeiro', async () => {
  const { loadAcao } = await import('../app/composables/useAcao.ts')
  const { chamadas, soltarPerfil } = bancada(503)
  const carga = loadAcao('/api/backend', 'PETR4')
  await tique()
  assert.deepEqual(chamadas, ['/api/backend/tickers/PETR4'])
  soltarPerfil()
  await assert.rejects(carga, (e: Erro) => e.statusCode === 503)
})

test('o useAcao só marca conhecido no servidor, pelo contexto do evento', () => {
  // leitura do código: no navegador não há a lista e a regra antiga vale
  // (o teste acima cobre o comportamento de loadAcao com e sem o universo)
  return import('node:fs').then(({ readFileSync }) => {
    const src = readFileSync(new URL('../app/composables/useAcao.ts', import.meta.url), 'utf8')
    assert.match(src, /const conhecido = import\.meta\.server\s*&& \(useRequestEvent\(\)\?\.context\.tickerNoUniverso/)
    assert.match(src, /return loadAcao\(base, ticker, shape === 'flex', conhecido\)/)
    const plugin = readFileSync(new URL('../server/plugins/universo-de-ativos.ts', import.meta.url), 'utf8')
    assert.match(plugin, /event\.context\.tickerNoUniverso = tickerNoUniverso/)
  })
})
