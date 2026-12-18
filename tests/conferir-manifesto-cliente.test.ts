/**
 * O build falha se o layout sumir do manifesto do cliente (auditoria 17/12/2026, N1):
 * sem a chave, o HTML só faz prefetch do JS e do CSS que a hidratação de toda página espera.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CANDIDATOS, problemasDoManifesto } from '../scripts/conferir-manifesto-cliente.mjs'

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
  // o recado preguiçoso (N5) importa o useRecado, que o layout também usa
  assert.match(cfg, /if \(id\.includes\('\/composables\/useRecado\.ts'\)\) return 'recado'/)
})

test('o pré-calculado que o servidor usa para montar o HTML também é conferido', () => {
  const bom = { dependencies: { 'layouts/default.vue': { scripts: {}, styles: {}, preload: {}, prefetch: {} }, 'pages/index.vue': {} }, entrypoints: [], modules: {} }
  assert.deepEqual(problemasDoManifesto(bom), [])
  const ruim = { dependencies: { 'pages/index.vue': {} }, entrypoints: [], modules: {} }
  assert.match(problemasDoManifesto(ruim)[0]!, /layouts\/default\.vue/)
})

test('a conferência procura o build onde o Nuxt 4 escreve (node_modules/.cache) e no servidor gerado', () => {
  // o .nuxt/dist pode ser de um build antigo: vale o arquivo mais novo
  assert.equal(CANDIDATOS.manifesto[0], 'node_modules/.cache/nuxt/.nuxt/dist/server/client.manifest.mjs')
  assert.ok(CANDIDATOS.precalculado.includes('.output/server/chunks/build/client.precomputed.mjs'))
  assert.ok(CANDIDATOS.precalculado.some(c => c.startsWith('.vercel/output/functions/')))
})

test('revisão da leva 1 (B2): o runtime do Vue tem chunk próprio e não vai parar no chunk do recado', () => {
  const cfg = readFileSync(new URL('../nuxt.config.ts', import.meta.url), 'utf8')
  const manual = cfg.slice(cfg.indexOf('manualChunks(id: string)'), cfg.indexOf('manualChunks(id: string)') + 900)
  assert.match(manual, /return 'recado'/)
  assert.match(manual, /\(@vue\\\/\(runtime-core\|runtime-dom\|reactivity\|shared\)\|vue\)\\\/\/\.test\(id\)\) return 'vue'/)
})
