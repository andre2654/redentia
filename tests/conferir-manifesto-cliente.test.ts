/**
 * O build falha se o layout sumir do manifesto do cliente (auditoria 17/12/2026, N1):
 * sem a chave, o HTML só faz prefetch do JS e do CSS que a hidratação de toda página espera.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { problemasDoManifesto } from '../scripts/conferir-manifesto-cliente.mjs'

const entrada = { resourceType: 'script', module: true, file: 'BP3VgM_x.js', isEntry: true }

test('manifesto com o layout passa', () => {
  const bom = {
    '../node_modules/nuxt/dist/app/entry.js': entrada,
    'layouts/default.vue': { resourceType: 'script', module: true, file: 'C3Jf2gqH.js', isDynamicEntry: true, css: ['default.DH1DmkcS.css'] },
    'pages/index.vue': { resourceType: 'script', module: true, file: 'Dx1.js', isDynamicEntry: true },
  }
  assert.deepEqual(problemasDoManifesto(bom), [])
})

test('manifesto sem o layout (o layout virou namespace de outro chunk) falha', () => {
  const ruim = {
    '../node_modules/nuxt/dist/app/entry.js': entrada,
    '_CeotZbab.js': { resourceType: 'script', module: true, file: 'CeotZbab.js' },
    'pages/index.vue': { resourceType: 'script', module: true, file: 'Dx1.js', isDynamicEntry: true },
  }
  const p = problemasDoManifesto(ruim)
  assert.equal(p.length, 1)
  assert.match(p[0], /layouts\/default\.vue/)
})

test('manifesto vazio, ausente ou com o layout sem .js falha', () => {
  assert.equal(problemasDoManifesto({}).length, 1)
  assert.equal(problemasDoManifesto(undefined).length, 1)
  assert.equal(problemasDoManifesto({ 'layouts/default.vue': { file: 'default.css' } }).length, 1)
})

test('o build de produção roda a conferência depois do nuxt build, e o ChatPilula tem chunk próprio', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.match(pkg.scripts.build, /nuxt build && node scripts\/conferir-manifesto-cliente\.mjs(?: &&|$)/)
  const cfg = readFileSync(new URL('../nuxt.config.ts', import.meta.url), 'utf8')
  assert.match(cfg, /if \(id\.includes\('\/components\/chat\/ChatPilula\.vue'\)\) return 'chat-pilula'/)
})
