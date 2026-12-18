/** O painel aquece o turno no chat-service no primeiro texto de cada abertura (auditoria 17/12/2026, #124). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { criarAquecimento } from '../app/utils/aquecimentoDoChat.ts'

test('uma chamada só por abertura, no primeiro texto; reabrir permite outra', () => {
  let n = 0
  const a = criarAquecimento(() => { n++ })
  a.aoAbrir()
  a.aoDigitar(''); assert.equal(n, 0)
  a.aoDigitar('q'); a.aoDigitar('qu'); a.aoDigitar('qua')
  assert.equal(n, 1)
  a.aoAbrir(); a.aoDigitar('x')
  assert.equal(n, 2)
})

test('sem sessão nenhuma chamada; com sessão GET /stream/aquecer com o mesmo Authorization, sem esperar nem mostrar erro', () => {
  const src = readFileSync(new URL('../app/composables/useNuChat.ts', import.meta.url), 'utf8')
  const corpo = src.slice(src.indexOf('function aquecer()'), src.indexOf('function aquecer()') + 300)
  assert.match(corpo, /if \(!import\.meta\.client \|\| !token\.value\) return/)
  assert.match(corpo, /void fetch\(apiUrl\('\/stream\/aquecer'\), \{ method: 'GET', headers: buildHeaders\(\), keepalive: true \}\)\.catch\(\(\) => \{\}\)/)
  const painel = readFileSync(new URL('../app/components/chat/ChatPainel.vue', import.meta.url), 'utf8')
  assert.match(painel, /watch\(texto, \(t\) => \{ if \(aberto\.value\) aquecimento\.aoDigitar\(t\) \}\)/)
})
