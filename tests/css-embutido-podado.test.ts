/**
 * Poda do CSS embutido por resposta (auditoria 17/12/2026, N2). Sai do <style> só a regra com escopo
 * de componente ([data-v-…]) que não pode casar com o HTML desta resposta; o resto fica intacto.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { escoposDoCss, podarCssEmbutido } from '../server/utils/css-embutido-podado.ts'

const A = 'data-v-aaaaaaaa'
const B = 'data-v-bbbbbbbb'
const html = `<div class="cartao ativo" ${A}><span class="nome" ${A}>x</span></div><p class="solto">y</p>`
const podar = (css: string, protegidos: string[] = []) =>
  podarCssEmbutido([`<style>${css}</style>`], html, new Set(protegidos))[0]!.replace(/^<style>|<\/style>$/g, '')

test('mantém a regra com escopo que casa e tira a que não pode casar', () => {
  assert.equal(podar(`.cartao[${A}]{color:red}`), `.cartao[${A}]{color:red}`)
  assert.equal(podar(`.menu--aberto[${A}]{display:block}`), '')
  // escopo de componente que não está na página
  assert.equal(podar(`.cartao[${B}]{color:red}`), '')
  // classe composta: todas as obrigatórias precisam estar no HTML
  assert.equal(podar(`.cartao.ativo .nome[${A}]{x:1}`), `.cartao.ativo .nome[${A}]{x:1}`)
  assert.equal(podar(`.cartao.aberto .nome[${A}]{x:1}`), '')
})

test('lista de seletores: fica só quem pode casar', () => {
  assert.equal(podar(`.cartao[${A}],.sumiu[${A}]{x:1}`), `.cartao[${A}]{x:1}`)
})

test('regra sem escopo, @font-face, @keyframes e seletor com escape ficam intactos', () => {
  for (const css of ['.qualquer{x:1}', '@font-face{font-family:F;src:url(a.woff2)}', '@keyframes giro{0%{a:1}to{a:2}}', `.a\\:b[${A}]{x:1}`])
    assert.equal(podar(css), css)
})

test('classe dentro de :not(), :is(), :where() ou :has() não é obrigatória', () => {
  for (const sel of [`.cartao:not(.aberto)[${A}]`, `.cartao:is(.x,.y)[${A}]`, `.cartao:where(.z)[${A}]`, `.cartao:has(.w)[${A}]`])
    assert.equal(podar(`${sel}{x:1}`), `${sel}{x:1}`)
})

test('@media e @supports: poda por dentro e some quando fica vazio', () => {
  assert.equal(podar(`@media (max-width:800px){.cartao[${A}]{x:1}.sumiu[${A}]{y:2}}`), `@media (max-width:800px){.cartao[${A}]{x:1}}`)
  assert.equal(podar(`@supports (display:grid){.sumiu[${A}]{y:2}}`), '')
})

test('escopo protegido (CSS do entry.css, sem <link>) nunca é podado', () => {
  assert.equal(podar(`.menu--aberto[${B}]{display:block}`, [B]), `.menu--aberto[${B}]{display:block}`)
  assert.deepEqual([...escoposDoCss(`.x[${A}]{a:1}.y[${B}]{b:2}.z[${A}]{c:3}`)].sort(), [A, B])
})

test('só mexe no conteúdo de <style>; o resto do head fica igual', () => {
  const head = ['<meta charset="utf-8">', `<link rel="stylesheet" href="/_nuxt/x.css">`, `<style>.sumiu[${A}]{x:1}.qualquer{y:2}</style>`]
  assert.deepEqual(podarCssEmbutido(head, html, new Set()), [head[0], head[1], '<style>.qualquer{y:2}</style>'])
})

test('o plugin poda depois do render com o documento inteiro, e o build injeta os escopos do entry.css', () => {
  const plugin = readFileSync(new URL('../server/plugins/css-embutido-podado.ts', import.meta.url), 'utf8')
  assert.match(plugin, /import escopos from '#escopos-do-entry'/)
  assert.match(plugin, /html\.htmlAttrs.*html\.bodyAttrs.*html\.bodyPrepend.*html\.body\.join.*html\.bodyAppend/)
  const cfg = readFileSync(new URL('../nuxt.config.ts', import.meta.url), 'utf8')
  // revisão R-M1: o virtual lê o buildDir real (qualquer preset), nunca pastas fixas
  assert.match(cfg, /cfg\.virtual\['#escopos-do-entry'\] = \(\) => nuxt\.options\.dev/)
  assert.match(cfg, /escoposDoEntry\(lerEntryCss\(clienteDir\(\)\)\)/)
  assert.match(cfg, /join\(nuxt\.options\.buildDir, 'dist\/client\/_nuxt'\)/)
  assert.doesNotMatch(cfg, /'\.\/\.nuxt\/dist\/client\/_nuxt', '\.\/\.output\/public\/_nuxt'/)
})

// Revisão da leva 1, B4: limites do analisador; na dúvida, não poda.
test('class com aspas simples (v-html) conta como classe do documento', () => {
  const head = [`<style>.destaque[${A}]{x:1}</style>`]
  assert.deepEqual(podarCssEmbutido(head, `<div ${A}><p class='destaque'>x</p></div>`, new Set()), head)
})

test('classe com caractere fora do ASCII não é podada', () => {
  const head = [`<style>.ação[${A}]{x:1}</style>`]
  assert.deepEqual(podarCssEmbutido(head, `<div ${A} class="outra"></div>`, new Set()), head)
})

test('comentário com chave ou url() sem aspas com chave: o bloco fica inteiro', () => {
  const comComentario = [`<style>/* { */.sumiria[${A}]{x:1}</style>`]
  assert.deepEqual(podarCssEmbutido(comComentario, `<div ${A}></div>`, new Set()), comComentario)
  const comUrl = [`<style>.a[${A}]{background:url(x{y}.png)}.sumiria[${A}]{x:1}</style>`]
  assert.deepEqual(podarCssEmbutido(comUrl, `<div ${A}></div>`, new Set()), comUrl)
})
