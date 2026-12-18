/**
 * Ticker da B3 com dígito no meio (B3SA3, e BDRs como M1TA34) é ticker como os
 * outros. Em 13/11/2026 cinco lugares do front tinham uma cópia da regra que
 * pede quatro LETRAS antes do número e deixavam esses papéis de fora: o logo do
 * ativo, o herói do cadastro, o convite do preço teto e as calculadoras de
 * preço teto e de dividend yield. A forma do ticker mora em utils/tickerClass.ts.
 *
 * Este teste segura as duas calculadoras e barra cópia nova: a expressão de
 * quatro letras só fica onde é outra decisão, na lista abaixo, com o motivo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { globais } from './montar-sfc.ts'
import { symbolShape } from '../app/utils/tickerClass.ts'

const raiz = new URL('../', import.meta.url).pathname
const ler = (p: string) => readFileSync(join(raiz, p), 'utf8')

/** `[A-Z]{4}` seguido de um ou dois dígitos, com ou sem grupo: a regra que deixa a B3SA3 de fora */
const QUATRO_LETRAS = /\[A-Z\]\{4\}\)?(?:\\d|\[0-9\])\{1,2\}/

// Onde a regra de quatro letras fica de propósito. Arquivo novo aqui só com o motivo.
const CONHECIDOS: Record<string, string> = {
  // (o contorno das notícias saiu em 14/11/2026: o /news/ticker aceita B3SA3 desde o redentia-api#28)
  // texto de manchete: a forma larga casaria "COP30" como se fosse outro papel
  'app/utils/cadastro.ts': 'código de papel dentro de manchete',
  // a raiz da empresa são as quatro letras (PETR de PETR4); a B3SA3 volta inteira e é classe única
  'app/utils/cadeiaDaCarteira.ts': 'raiz da empresa',
}

function arquivos(dir: string): string[] {
  return readdirSync(join(raiz, dir)).flatMap((n) => {
    const p = join(dir, n)
    return statSync(join(raiz, p)).isDirectory() ? arquivos(p) : /\.(ts|vue)$/.test(p) ? [p] : []
  })
}

test('a regra única aceita dígito no meio e segue barrando quem não é da B3', () => {
  for (const t of ['B3SA3', 'M1TA34', 'A1MD34', 'PETR4', 'TAEE11']) assert.equal(symbolShape(t), 'b3', t)
  for (const t of ['BTC', 'AAPL', 'CDB', 'TESOURO SELIC 2029', '']) assert.notEqual(symbolShape(t), 'b3', t)
})

test('as calculadoras de preço teto e de dividend yield buscam o dado real de qualquer ticker da B3', () => {
  // Preço Teto valida a entrada da rota e só usa ITUB4 como padrão ou fallback.
  const teto = ler('app/pages/calculadora/preco-teto/index.vue')
  assert.match(teto, /codigoInvalido = computed\(.*symbolShape\(queryTicker\.value\) !== 'b3'/)
  assert.match(teto, /activeTicker = computed\(\(\) => codigoInvalido\.value \? 'ITUB4' : queryTicker\.value \|\| 'ITUB4'\)/)
  assert.match(teto, /const t = activeTicker\.value[\s\S]*?void seedFromBackend\(t\)/)
  assert.match(teto, /async function seedFromBackend[\s\S]*?await baseDaCalculadora\('\/api\/backend', t\)/)

  // Dividend Yield valida depois de iniciar o estado de consulta e antes do primeiro GET.
  const dy = ler('app/components/calculadoras/dividend-yield/CalcDividendYieldSection.vue')
  assert.match(dy, /if \(ticker && !anyNumeric\) \{[^}]*void seedFromBackend\(ticker\)/)
  const seed = dy.slice(dy.indexOf('async function seedFromBackend'))
  const busca = seed.indexOf('$fetch')
  assert.ok(busca > 0)
  assert.match(seed.slice(0, busca), /if \(symbolShape\(t\) !== 'b3'\) \{\s*estado\.value = 'erro'\s*return\s*\}/)
  assert.match(seed.slice(busca), /\/api\/backend\/tickers\/\$\{t\}/)
})

test('Preço Teto usa o perfil e os fundamentos de B3SA3 sem cair no exemplo de ITUB4', async () => {
  const { baseDaCalculadora } = await import('../app/composables/usePrecoTetoTicker.ts')
  const chamadas: string[] = []
  globais({
    $fetch: async (url: string) => {
      chamadas.push(url)
      if (url.endsWith('/tickers/B3SA3')) return { data: { ticker: 'B3SA3', name: 'B3', type: 'STOCK', market_price: 14.35 } }
      if (url.endsWith('/fundamentals/B3SA3/overview')) return { data: { key_statistics: { trailing_eps: 1.2345 } } }
      return { data: [] }
    },
  })
  const base = await baseDaCalculadora('/api/backend', 'B3SA3')
  assert.equal(base.nome, 'B3')
  assert.equal(base.price, 14.35)
  // a conta publicada da calculadora geral arredonda as entradas a 2 casas (auditoria #1)
  assert.equal(base.lpa, 1.23)
  assert.deepEqual(chamadas.sort(), [
    '/api/backend/dividends/B3SA3',
    '/api/backend/fundamentals/B3SA3/overview',
    '/api/backend/tickers/B3SA3',
  ])
})

test('nenhuma cópia nova da regra de quatro letras (ela deixa a B3SA3 de fora)', () => {
  const comACopia = [...arquivos('app'), ...arquivos('shared'), ...arquivos('server')].filter((p) => QUATRO_LETRAS.test(ler(p))).sort()
  // Apareceu um arquivo novo? Use symbolShape (utils/tickerClass.ts). Se a decisão for outra, ponha-o em CONHECIDOS com o motivo.
  assert.deepEqual(comACopia, Object.keys(CONHECIDOS).sort())
})
