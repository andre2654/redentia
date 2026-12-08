// O topo azul da calculadora de preço teto (site novo, 07/12/2026): a régua
// "Hoje · Teto" e a pergunta que a conversa já traz escrita. Nenhuma conta de
// preço teto mora no utils/preco-teto-azul.ts: só desenho e texto.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ancorasDaRegua, perguntaDoTeto, reguaDoTeto } from '../app/utils/preco-teto-azul.ts'

test('a régua põe hoje e o teto na mesma escala, longe das bordas', () => {
  const r = reguaDoTeto(41.78, 61)!
  assert.ok(r.hoje > 20 && r.hoje < 45, String(r.hoje))
  assert.ok(r.teto > 60 && r.teto < 85, String(r.teto))
  assert.equal(r.abaixo, true)
  const acima = reguaDoTeto(40, 30)!
  assert.equal(acima.abaixo, false)
  assert.ok(acima.hoje > acima.teto)
  for (const [p, t] of [[1, 100], [100, 1], [0.5, 0.6], [28, 32.41]] as const) {
    const x = reguaDoTeto(p, t)!
    for (const v of [x.hoje, x.teto]) assert.ok(v > 0 && v < 100, `${p}/${t}: ${v}`)
  }
})

test('sem preço ou sem teto não há régua', () => {
  assert.equal(reguaDoTeto(0, 30), null)
  assert.equal(reguaDoTeto(30, 0), null)
  assert.equal(reguaDoTeto(Number.NaN, 30), null)
})

test('as etiquetas abrem para dentro na borda e se separam quando ficam perto', () => {
  assert.deepEqual(ancorasDaRegua(30, 70, 1080), { hoje: 'c', teto: 'c', separadas: false })
  assert.deepEqual(ancorasDaRegua(65, 75, 350), { hoje: 'c', teto: 'c', separadas: true })
  assert.deepEqual(ancorasDaRegua(3, 80, 350), { hoje: 'd', teto: 'c', separadas: false })
  assert.deepEqual(ancorasDaRegua(10, 98, 350), { hoje: 'd', teto: 'e', separadas: false })
  // a régua dos números do quadro (R$ 41,78 e R$ 61,00) e a do exemplo ITUB4 no celular
  const quadro = reguaDoTeto(41.78, 61)!
  assert.equal(quadro.ancoras.pc.separadas, false)
  assert.equal(reguaDoTeto(28, 30)!.ancoras.cel.separadas, true)
})

test('a pergunta diz só o lado do teto, sem número de margem nem recomendação', () => {
  assert.equal(perguntaDoTeto('itub4', 28, 32.41, 'R$ 32,41'), 'Por que ITUB4 está abaixo do teto de R$ 32,41?')
  assert.equal(perguntaDoTeto('PETR4', 50, 40, 'R$ 40,00'), 'Por que PETR4 está acima do teto de R$ 40,00?')
  assert.equal(perguntaDoTeto('PETR4', 50, 0, 'R$ 0,00'), 'Como se calcula o preço teto de PETR4?')
  for (const q of [perguntaDoTeto('X', 1, 2, 'R$ 2,00'), perguntaDoTeto('X', 2, 1, 'R$ 1,00')]) {
    assert.doesNotMatch(q, /compr|vend|—/i)
  }
})

test('a página guarda o que o Google lê: title, H1 e o "Ver as 48" fechado no HTML', () => {
  const pagina = readFileSync(new URL('../app/pages/calculadora/preco-teto/index.vue', import.meta.url), 'utf8')
  assert.match(pagina, /title: 'Calculadora de Preço Teto 2026 - Grátis'/)
  assert.match(pagina, /<h1 class="ptz__h1 nu-t4-in">\n\s*Calculadora de Preço Teto e Preço Justo:\n\s*<em>Graham, Bazin, P\/L e VPA\.<\/em>/)
  // segunda passada (08/12/2026): a tabela de verdade (NuTabelaCartao); as 48 linhas
  // saem no HTML, as que passam de VISIVEIS escondidas (v-show), com um "Ver as 48" só
  assert.match(pagina, /<NuTabelaCartao[\s\S]*?:visiveis="VISIVEIS" :total="ACOES_BUSCADAS\.length"/)
  assert.match(pagina, /v-for="\(t, i\) in ACOES_BUSCADAS" v-show="!escondida\(i\)"/)
  assert.match(pagina, /definePageMeta\(\{ azul: true \}\)/)
  // a conta é a de sempre: computeAll do utils/preco-teto.ts
  assert.match(pagina, /computeAll\(\{/)
})
