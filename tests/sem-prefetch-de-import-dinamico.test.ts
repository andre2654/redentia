/**
 * Auditoria #18: o HTML não carrega <link rel="prefetch"> de import dinâmico
 * (9–39 por página). O hook build:manifest do nuxt.config.ts zera `prefetch`
 * em todo o manifesto; aqui ele é extraído e rodado sobre um manifesto de
 * exemplo. Medido no build: `/tese/bancos-brasileiros` e `/glossario` 10 → 0
 * links de prefetch (B: 34 e 36); 1ª abertura dos preguiçosos igual à do #17.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const cfg = readFileSync(new URL('../nuxt.config.ts', import.meta.url), 'utf8')

test('build:manifest zera o prefetch de todas as entradas e não mexe no resto', () => {
  const m = /'build:manifest': \((manifest)\) => \{\n\s*(for \(const chave of Object\.keys\(manifest\)\) manifest\[chave\]!\.prefetch = false)\n\s*\}/.exec(cfg)
  assert.ok(m, 'hook presente')
  const hook = new Function('manifest', m[2].replace('!.', '.')) as (x: Record<string, Record<string, unknown>>) => void
  const manifesto: Record<string, Record<string, unknown>> = {
    'components/cadastro/CadastroFolha.vue': { prefetch: true, preload: false, isDynamicEntry: true, file: 'a.js' },
    'layouts/default.vue': { prefetch: false, preload: true, file: 'b.js' },
  }
  hook(manifesto)
  assert.deepEqual(Object.values(manifesto).map(e => e.prefetch), [false, false])
  assert.equal(manifesto['layouts/default.vue']!.preload, true, 'modulepreload do layout continua')
})
