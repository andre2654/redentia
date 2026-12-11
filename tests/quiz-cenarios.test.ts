import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { opcaoEscolhida, opcoesNaOrdem, PERGUNTAS, tituloDaConta, veioPelosCenarios } from '../app/utils/quizAssinatura.ts'

const ver = PERGUNTAS.find((p) => p.id === 'ver')!
const ler = (p: string) => readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8')

test('quiz: quem veio pelos cenários acha os cenários no topo da pergunta 2', () => {
  for (const o of ['preco-teto-cenarios', 'inicio-cenarios', 'inicio-cenarios-conta', 'preco-teto']) {
    assert.equal(veioPelosCenarios(o), true, o)
    assert.equal(opcoesNaOrdem(ver, o)[0]!.id, 'risco', o)
    assert.equal(opcoesNaOrdem(ver, o).length, ver.opcoes.length)
  }
})

test('quiz: as outras origens veem a ordem de sempre', () => {
  for (const o of ['topo-mobile', 'muro', 'link', '']) {
    assert.equal(veioPelosCenarios(o), false, o)
    assert.deepEqual(opcoesNaOrdem(ver, o), ver.opcoes)
  }
  const bancos = PERGUNTAS.find((p) => p.id === 'bancos')!
  assert.deepEqual(opcoesNaOrdem(bancos, 'inicio-cenarios'), bancos.opcoes)
})

test('quiz: a conta diz o que vem depois dela, sem preço', () => {
  assert.equal(tituloDaConta({ ver: ['risco'] }), 'Crie a conta para ver os 2.000 cenários.')
  assert.equal(tituloDaConta({ ver: ['proventos'] }), 'Crie a conta para ver quanto a carteira paga.')
  assert.equal(tituloDaConta({}), 'Crie a conta para ver tudo somado.')
  for (const v of ['risco', 'proventos', 'indo', 'somado']) assert.doesNotMatch(tituloDaConta({ ver: [v] }), /R\$|grátis|pag[ao]r? por|cobr/i)
  assert.equal(opcaoEscolhida({ ver: ['risco'] })?.d, '2.000 cenários dos próximos 5 anos')
  assert.equal(opcaoEscolhida({}), undefined)
})

test('quiz: o componente usa a ordem, a etiqueta e o título da conta', () => {
  const q = ler('components/assinatura/AssinaturaQuiz.vue')
  assert.match(q, /opcoesNaOrdem\(passo\.pergunta, origem\)/)
  assert.match(q, /Você veio por aqui/)
  assert.match(q, /\{\{ tituloDaConta\(respostas\) \}\}/)
  assert.match(q, /Logo depois da conta/)
})

test('/assinar: a oferta fala dos 2.000 cenários e o preço não mudou', () => {
  const a = ler('pages/assinar.vue')
  assert.match(a, /Saiba se a sua carteira é/)
  assert.match(a, /Testada em 2\.000 cenários dos próximos 5 anos/)
  const u = ler('utils/assinatura.ts')
  assert.match(u, /value: 19\.99/)
})
