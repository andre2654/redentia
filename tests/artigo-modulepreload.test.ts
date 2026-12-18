/** Glossário e guias: o chunk do artigo entra em modulepreload no HTML (auditoria 17/12/2026, #19). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

test('a chave gerada é a do manifesto do Vite para o template do artigo', () => {
  const raiz = '/r/proj', src = '/r/proj/app', build = '/r/proj/node_modules/.cache/nuxt/.nuxt'
  const chave = relative(src, join(raiz, 'virtual:nuxt:' + encodeURIComponent(join(build, 'biblioteca', 'glossario-dividend-yield.ts'))))
  assert.equal(chave, '../virtual:nuxt:%2Fr%2Fproj%2Fnode_modules%2F.cache%2Fnuxt%2F.nuxt%2Fbiblioteca%2Fglossario-dividend-yield.ts')
  const mod = readFileSync(new URL('../modules/catalogos.ts', import.meta.url), 'utf8')
  assert.match(mod, /relative\(nuxt\.options\.srcDir,\s*join\(nuxt\.options\.rootDir, 'virtual:nuxt:' \+ encodeURIComponent\(join\(nuxt\.options\.buildDir, 'biblioteca', nome \+ '\.ts'\)\)\)\)/)
})

test('a página do guia põe a chave em ssrContext.modules só no servidor (o glossário manda o termo pronto no payload, #91)', () => {
  for (const p of ['guias']) {
    const src = readFileSync(new URL(`../app/pages/${p}/[slug].vue`, import.meta.url), 'utf8')
    assert.match(src, /if \(import\.meta\.server && Object\.hasOwn\(chavesDosArtigos, slug\)\) \{\n\s+\(useSSRContext\(\)\?\.modules as Set<string> \| undefined\)\?\.add\(chavesDosArtigos\[slug\]!\)/)
  }
})
