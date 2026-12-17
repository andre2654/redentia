/**
 * /fiis, /rankings/fiis e /rankings/small-caps vão direto ao backend no SSR (auditoria 17/12/2026, N9).
 * Pelo proxy local (/api/backend) a chamada em memória ignora o AbortSignal: o `timeout` não valia e
 * uma API parada segurava o SSR até o limite da função. Sem repetição (`retry: 0`): o ofetch repete
 * também 503 e timeout, o que dobraria a espera numa API em sobrecarga. No navegador segue o proxy.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

for (const [pagina, caminho, timeout] of [
  ['app/pages/fiis.vue', '/rankings/top-dividend-yield?type=REIT&limit=100&min_cap=0', 8000],
  ['app/pages/rankings/fiis.vue', '/rankings/top-dividend-yield?type=REIT&limit=100&min_cap=0', 8000],
  ['app/pages/rankings/small-caps.vue', '/tickers-full', 20000],
] as const) {
  test(`${pagina}: SSR direto no backend, com timeout que vale e sem repetição`, () => {
    const src = ler(pagina)
    assert.match(src, /const baseDoBackend = import\.meta\.server\s*\? String\(useRuntimeConfig\(\)\.backendDirectBase \|\| 'https:\/\/redentia-api\.saraivada\.com\/api'\)\s*: '\/api\/backend'/)
    const i = src.indexOf(`baseDoBackend + '${caminho}'`)
    assert.ok(i > 0, 'a chamada usa a base escolhida')
    const opcoes = src.slice(i, src.indexOf('})', i))
    assert.match(opcoes, new RegExp(`timeout: ${timeout}`))
    assert.match(opcoes, /retry: 0/)
    assert.doesNotMatch(src, /\$fetch<[^>]*>\(\s*'\/api\/backend\//, 'nenhuma chamada fixa no proxy local')
  })
}
