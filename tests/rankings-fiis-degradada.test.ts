/**
 * /rankings/fiis degradado não fica 15 min na borda (auditoria 17/12/2026,
 * fecho da leva 2a / C3): lista de DY ou volumes que falharam → a resposta
 * sai `private, no-store`, no padrão da Preço Teto. A página saudável segue
 * com a política pública do middleware (o cabeçalho só é tocado na falha).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../app/pages/rankings/fiis.vue', import.meta.url), 'utf8')

test('o ref do cache-control é pego no servidor antes de qualquer await', () => {
  const i = src.indexOf("useResponseHeader('cache-control')")
  assert.ok(i > 0)
  assert.ok(i < src.indexOf('= await '), 'antes do primeiro await')
  assert.match(src, /import\.meta\.server \? useResponseHeader\('cache-control'\) : null/)
  assert.match(src, /cacheDaResposta\.value = 'private, no-store'/)
})

test('as duas falhas (lista e volumes) marcam a resposta; o caminho saudável não', () => {
  const corpo = src.slice(src.indexOf("useAsyncData('rankings-fiis'"), src.indexOf("{ default: () => vazio }"))
  const catches = [...corpo.matchAll(/catch \{([\s\S]*?)\n\s{2,4}\}/g)].map((m) => m[1])
  assert.equal(catches.length, 2)
  for (const c of catches) assert.match(c!, /degradada\(\)/)
  assert.equal((corpo.match(/degradada\(\)/g) ?? []).length, 2, 'só nas falhas')
})
