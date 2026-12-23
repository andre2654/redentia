/**
 * O convite dos 2.000 cenários (AssinaturaCenarios, 10/12/2026): o leque vira a
 * chamada da assinatura na conta do preço teto e na home de quem entrou, sem preço,
 * cartão nem cobrança, com a origem curta que o quiz e o GA4 leem.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const semComentarios = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

test('o convite leva o visitante ao quiz, a conta ao quiz na página e quem assina à carteira', () => {
  const src = ler('app/components/assinatura/AssinaturaCenarios.vue')
  assert.match(src, /`\/assinar\?quiz=1&de=\$\{props\.de\}`/)
  assert.match(src, /quiz\.abrir\(origem\(props\.de\)\)/)
  assert.match(src, /perfil\.value === 'assinante'\) return '\/carteira'/)
  assert.match(src, /<HomeLeque tom="carvao" \/>/)
  assert.match(src, /'cenarios_convite_view'/)
  assert.match(src, /'cenarios_convite_click'/)
})

test('o convite não fala de preço, cartão nem cobrança', () => {
  const src = semComentarios(ler('app/components/assinatura/AssinaturaCenarios.vue'))
  assert.doesNotMatch(src, /R\$|\/mês|cartão|cobran|grátis|19,99/i)
})

test('o convite mora no fim da conta do preço teto e na home aberta, com origens curtas', () => {
  const hub = semComentarios(ler('app/pages/calculadora/preco-teto/index.vue'))
  const home = ler('app/components/home/HomeContent.vue')
  assert.match(hub, /<AssinaturaCenarios\s+de="preco-teto-cenarios"/)
  assert.match(home, /<LazyAssinaturaCenarios de="inicio-cenarios"/)
  // Uma chamada no encerramento, sem intercalar ofertas com o cálculo e os papéis.
  assert.ok(hub.indexOf('<NuFaqAccordion') > hub.indexOf('</CalcConta>'))
  assert.ok(hub.indexOf('<AssinaturaCenarios') > hub.indexOf('<NuFaqAccordion'))
  // home de quem entrou: antes das ferramentas abertas. O visitante vê a home nova desde 14/12/2026 (HomeNova),
  // que tem a própria seção dos 2.000 cenários; a bolsa e os rankings saíram da home dele (tests/home-nova.test.ts)
  assert.ok(home.indexOf('<LazyAssinaturaCenarios') > home.indexOf('<HomeNova'))
  assert.ok(home.indexOf('<LazyAssinaturaCenarios') < home.indexOf('<LazyHomeMais'))
  for (const de of ['preco-teto-cenarios', 'inicio-cenarios']) assert.ok(de.length <= 24, de)
})

test('na tela a palavra é "cenários", nunca "futuros", para os caminhos simulados', () => {
  // proventos, juros, lucros e contratos futuros são outra coisa e ficam
  const SIMULADOS = /(?:\d|\}\}|<\/b>) futuros\b|\bfuturos (?:testados|possíveis|simulados|para os próximos)|cenários futuros/i
  const raiz = new URL('../', import.meta.url).pathname
  const arquivos = globSync(['app/**/*.vue', 'app/**/*.ts', 'shared/**/*.ts', 'server/routes/**/*.ts'], { cwd: raiz })
  assert.ok(arquivos.length > 400, String(arquivos.length))
  for (const arquivo of arquivos) {
    const achado = semComentarios(ler(arquivo)).match(SIMULADOS)
    assert.equal(achado, null, `${arquivo}: "${achado?.[0]}"`)
  }
})

test('nas páginas de preço teto o convite é só o fecho, sem o texto nem os pontos da home', () => {
  // essas páginas não mudam até 25/01/2027: os textos que o componente troca não podem chegar nelas
  const usos = ['app/pages/calculadora/preco-teto/index.vue', 'app/pages/calculadora/preco-teto/fii.vue', 'app/components/calc/CalcPrecoTetoTicker.vue', 'app/components/calc/CalcPrecoTetoMetodo.vue']
    .flatMap((f) => [...semComentarios(ler(f)).matchAll(/<(?:Lazy)?AssinaturaCenarios\b[^>]*>/g)].map((m) => m[0]))
  assert.equal(usos.length, 4)
  for (const uso of usos) assert.match(uso, /\sfecho\s/, uso)
  const src = ler('app/components/assinatura/AssinaturaCenarios.vue')
  const fecho = src.slice(src.indexOf('<div v-if="fecho"'), src.indexOf('<section v-else'))
  assert.match(fecho, /<NuFecho titulo="Sua carteira em 2\.000 cenários">/)
  assert.doesNotMatch(fecho, /PONTOS|\btexto\b/)
})
