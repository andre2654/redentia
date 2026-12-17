/**
 * A hidratação espera os .css da página (auditoria 17/12/2026, N2, risco R7) — só as folhas
 * que trazem regras podadas desta resposta, pelo estado do próprio elemento, com teto de 3 s
 * (revisão da leva 1, R-M3).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { esperarFolhas, folhasPendentes, TETO_DA_ESPERA_MS } from '../app/utils/folhasDeEstilo.ts'
import { cssSemBloquear } from '../server/utils/css-sem-bloquear.ts'
import { cssPorEscopoDosArquivos, marcarFolhasDaEspera, podarCssEmbutido } from '../server/utils/css-embutido-podado.ts'

class LinkFalso extends EventTarget {
  media = 'print'
  dataset: Record<string, string> = {}
  marcada: boolean
  constructor(marcada = true) { super(); this.marcada = marcada }
  chegar() { this.media = 'all'; this.dispatchEvent(new Event('load')) }
  falhar() { this.dataset.falhou = '1'; this.dispatchEvent(new Event('error')) }
}
const doc = (links: LinkFalso[]) => ({ querySelectorAll: (sel: string) => links.filter(l => !sel.includes('[data-espera]') || l.marcada) }) as unknown as Document

test('pendente é só a folha marcada que ainda não carregou nem falhou', () => {
  const a = new LinkFalso(); a.media = 'all' // já carregou (onload trocou o media)
  const b = new LinkFalso()
  const c = new LinkFalso(); c.dataset.falhou = '1' // erro de rede antes do JS: o onerror marcou
  const d = new LinkFalso(false) // sem regra podada nesta resposta: não segura a hidratação
  assert.deepEqual(folhasPendentes(doc([a, b, c, d])), [b])
})

test('espera todas chegarem; falha também libera', async () => {
  const b = new LinkFalso(), c = new LinkFalso()
  let pronto = false
  const espera = esperarFolhas([b, c] as never).then(() => { pronto = true })
  b.chegar()
  await new Promise(r => setTimeout(r, 5))
  assert.equal(pronto, false)
  c.falhar()
  await espera
  assert.equal(pronto, true)
})

test('folha que nunca chega: libera no teto (padrão 3 s)', async () => {
  assert.equal(TETO_DA_ESPERA_MS, 3000)
  const t0 = Date.now()
  await esperarFolhas([new LinkFalso()] as never, 30)
  assert.ok(Date.now() - t0 < 1000)
})

test('o servidor marca só a folha com a regra podada, e o css-sem-bloquear marca a falha no elemento', () => {
  const A = 'data-v-aaaaaaaa', B = 'data-v-bbbbbbbb'
  const mapa = cssPorEscopoDosArquivos({ 'menu.X.css': `.aberto[${A}]{x:1}`, 'outro.Y.css': `.z[${B}]{y:1}`, 'entry.E.css': `.q[${A}]{}` })
  assert.deepEqual(mapa, { [A]: ['menu.X.css'], [B]: ['outro.Y.css'] })
  const head = [`<link rel="stylesheet" href="/_nuxt/menu.X.css"><link rel="stylesheet" href="/_nuxt/outro.Y.css"><style>.aberto[${A}]{x:1}.z[${B}]{y:1}</style>`]
  const podados = new Set<string>()
  const podado = podarCssEmbutido(head, `<div ${A} class="fechado"></div><p ${B} class="z"></p>`, new Set(), podados)
  assert.deepEqual([...podados], [A])
  const marcado = marcarFolhasDaEspera(podado, podados, mapa).map(cssSemBloquear).join('')
  assert.match(marcado, /<link data-espera rel="stylesheet" href="\/_nuxt\/menu\.X\.css" media="print" onload="this\.media='all'" onerror="this\.dataset\.falhou=1">/)
  assert.match(marcado, /<link rel="stylesheet" href="\/_nuxt\/outro\.Y\.css" media="print"/)
  assert.equal(marcarFolhasDaEspera(head, new Set(), mapa), head)
})

test('o plugin roda antes da hidratação, só na carga hidratada, com o teto configurável', () => {
  const src = readFileSync(new URL('../app/plugins/00.css-antes-da-hidratacao.client.ts', import.meta.url), 'utf8')
  assert.match(src, /enforce: 'pre'/)
  assert.match(src, /if \(!nuxtApp\.isHydrating\) return/)
  assert.match(src, /if \(pendentes\.length\) await esperarFolhas\(pendentes, Number\(useRuntimeConfig\(\)\.public\.cssEsperaMs\) \|\| TETO_DA_ESPERA_MS\)/)
  assert.doesNotMatch(src, /parallel: true/)
})
