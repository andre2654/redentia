/**
 * A hidratação espera os .css da página (auditoria 17/12/2026, N2, risco R7): com o CSS embutido
 * podado, a regra do menu aberto mora no .css, e o menu não pode abrir sem estilo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { esperarFolhas, folhasPendentes } from '../app/utils/folhasDeEstilo.ts'

class LinkFalso extends EventTarget {
  sheet: object | null
  href: string
  constructor(href: string, carregado: boolean) { super(); this.href = href; this.sheet = carregado ? {} : null }
  chegar() { this.sheet = {}; this.dispatchEvent(new Event('load')) }
  falhar() { this.dispatchEvent(new Event('error')) }
}
const doc = (links: LinkFalso[]) => ({ querySelectorAll: () => links }) as unknown as Document
const como = (l: LinkFalso[]) => l as unknown as HTMLLinkElement[]

test('pendente é a folha sem sheet cuja busca não terminou', () => {
  const a = new LinkFalso('/_nuxt/a.css', true)
  const b = new LinkFalso('/_nuxt/b.css', false)
  const c = new LinkFalso('/_nuxt/c.css', false) // 404: a busca terminou, sheet não vem
  assert.deepEqual(folhasPendentes(doc([a, b, c]), href => href === '/_nuxt/c.css'), [b])
})

test('espera todas chegarem; falha também libera', async () => {
  const b = new LinkFalso('/b.css', false)
  const c = new LinkFalso('/c.css', false)
  let pronto = false
  const espera = esperarFolhas(como([b, c])).then(() => { pronto = true })
  b.chegar()
  await new Promise(r => setTimeout(r, 5))
  assert.equal(pronto, false)
  c.falhar()
  await espera
  assert.equal(pronto, true)
})

test('um erro de rede sem evento não prende a página: há teto', async () => {
  const t0 = Date.now()
  await esperarFolhas(como([new LinkFalso('/nunca.css', false)]), 30)
  assert.ok(Date.now() - t0 < 1000)
})

test('o plugin roda antes da hidratação e só na carga hidratada', () => {
  const src = readFileSync(new URL('../app/plugins/00.css-antes-da-hidratacao.client.ts', import.meta.url), 'utf8')
  assert.match(src, /enforce: 'pre'/)
  assert.match(src, /if \(!nuxtApp\.isHydrating\) return/)
  assert.match(src, /if \(pendentes\.length\) await esperarFolhas\(pendentes\)/)
  assert.doesNotMatch(src, /parallel: true/)
})
