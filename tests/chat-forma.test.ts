/**
 * A forma da resposta no painel (05/12/2026, utils/chat-forma.ts): o texto em
 * bolhas pela linha em branco, estável enquanto o stream chega; as peças no
 * ponto do fio; o número de cada peça escrito na unidade dela (format.ts).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MAX_BOLHAS, barraDoRanking, bolhasDaResposta, caminhoDaSerie, forcaDoCalor, itensDaResposta, posicoesDaFaixa, progressoDaMeta } from '../app/utils/chat-forma.ts'
import { cortarPalavraIncompleta } from '../app/utils/revelar-palavras.ts'
import { diaMesDaFonte, valorDaPeca } from '../app/utils/format.ts'
import type { PecaNaResposta } from '../app/types/chat-pecas.ts'

const FIX = JSON.parse(readFileSync(new URL('./fixtures/conversa-pecas.json', import.meta.url), 'utf8'))

test('linha em branco separa as bolhas; a linha em branco sozinha não cria balão', () => {
  assert.deepEqual(bolhasDaResposta('caiu 1,2%, tá em R$ 38,40 (14h32).\n\nquer o detalhe?'), ['caiu 1,2%, tá em R$ 38,40 (14h32).', 'quer o detalhe?'])
  assert.deepEqual(bolhasDaResposta('uma\n \n\t\nduas\n\n\n'), ['uma', 'duas'])
  assert.deepEqual(bolhasDaResposta('linha 1\nlinha 2'), ['linha 1\nlinha 2'])
  assert.deepEqual(bolhasDaResposta(''), [])
  assert.deepEqual(bolhasDaResposta('\n\n'), [])
})

test('lista, tabela e o que segue os dois-pontos continuam a bolha de antes', () => {
  assert.deepEqual(bolhasDaResposta('Os mais pedidos:\n\nComo está minha carteira'), ['Os mais pedidos:\n\nComo está minha carteira'])
  assert.deepEqual(bolhasDaResposta('O que pesa.\n\n- juros\n- dólar\n\n1. um'), ['O que pesa.\n\n- juros\n- dólar\n\n1. um'])
  assert.deepEqual(bolhasDaResposta('Custos.\n\n| a | b |\n|---|---|\n| 1 | 2 |'), ['Custos.\n\n| a | b |\n|---|---|\n| 1 | 2 |'])
  // número que abre frase não é lista
  assert.deepEqual(bolhasDaResposta('Fechou.\n\n2025 foi bom.'), ['Fechou.', '2025 foi bom.'])
})

test(`no máximo ${MAX_BOLHAS} bolhas: o resto se junta à última, como parágrafo`, () => {
  assert.deepEqual(bolhasDaResposta('a\n\nb\n\nc\n\nd\n\ne'), ['a', 'b', 'c\n\nd\n\ne'])
})

test('durante o stream o corte é estável: nenhuma bolha pisca, some ou volta', () => {
  const final = 'Sua carteira subiu hoje.\n\nQuem puxou foi HGLG11:\n\n- HGLG11 +1,9%\n- ITSA4 +0,6%\n\nVALE3 é a única no vermelho.\n\nQuer ver o mês?'
  const alvo = bolhasDaResposta(final)
  let antes: string[] = []
  for (let n = 1; n <= final.length; n++) {
    const agora = bolhasDaResposta(cortarPalavraIncompleta(final.slice(0, n), n === final.length))
    assert.ok(agora.length >= antes.length, `bolha sumiu em ${n}`)
    assert.ok(agora.every((b) => b.trim().length > 0), `balão vazio em ${n}`)
    // as bolhas fechadas não mudam mais; só a última cresce
    for (let k = 0; k < agora.length - 1; k++) assert.equal(agora[k], alvo[k], `bolha ${k} mudou em ${n}`)
    if (antes.length) assert.ok(agora[antes.length - 1]!.startsWith(antes[antes.length - 1]!), `a bolha em curso encolheu em ${n}`)
    antes = agora
  }
  assert.deepEqual(antes, alvo)
})

test('as peças entram no ponto do fio; as do histórico, no fim; sem bolhas, um balão só', () => {
  const p = (id: string, apos?: number): PecaNaResposta => ({ id, peca: FIX.ranking, ...(apos === undefined ? {} : { apos }) })
  const texto = 'Rodando na sua carteira, 1 ano.\n\nÉ projeção, não previsão.'
  const corte = 'Rodando na sua carteira, 1 ano.\n\n'.length
  const itens = itensDaResposta(texto, [p('c', corte)])
  assert.deepEqual(itens.map((i) => (i.k === 'bolha' ? `b${i.n}:${i.texto}` : `p:${i.peca.id}`)), ['b0:Rodando na sua carteira, 1 ano.', 'p:c', 'b1:É projeção, não previsão.'])
  // peça antes de todo texto, peça sem apos no fim
  const de = itensDaResposta('Resumo: três dias ruins.', [p('t', 0), p('h')])
  assert.deepEqual(de.map((i) => (i.k === 'bolha' ? 'b' : i.peca.id)), ['t', 'b', 'h'])
  // o histórico antigo: o texto inteiro num balão, com os parágrafos dentro
  const velho = itensDaResposta('Parágrafo 1.\n\nParágrafo 2.\n\nParágrafo 3.\n\nParágrafo 4.', [], false)
  assert.equal(velho.length, 1)
  assert.equal(velho[0]!.k === 'bolha' && velho[0]!.texto, 'Parágrafo 1.\n\nParágrafo 2.\n\nParágrafo 3.\n\nParágrafo 4.')
  // só peça, sem texto
  assert.deepEqual(itensDaResposta('', [p('x', 0)]).map((i) => i.k), ['peca'])
})

test('o número na unidade da peça, em pt-BR', () => {
  assert.equal(valorDaPeca(184320, 'brl'), 'R$ 184.320')
  assert.equal(valorDaPeca(1148.6, 'brl'), 'R$ 1.148,60')
  assert.equal(valorDaPeca(-22.6, 'brl'), '-R$ 22,60')
  assert.equal(valorDaPeca(4310, 'brl', { sinal: true }), '+R$ 4.310')
  assert.equal(valorDaPeca(142000, 'brl', { curto: true }), 'R$ 142 mil')
  assert.equal(valorDaPeca(1250000, 'brl', { curto: true }), 'R$ 1,3 mi')
  assert.equal(valorDaPeca(0.8, 'pct'), '+0,80%')
  assert.equal(valorDaPeca(-1.4, 'pct'), '-1,40%')
  assert.equal(valorDaPeca(29.47, 'pct'), '+29,47%')
  assert.equal(valorDaPeca(42, 'pct', { sinal: false }), '42%')
  assert.equal(valorDaPeca(0.92, 'pct', { sinal: false }), '0,92%')
  assert.equal(valorDaPeca(128450.3, 'pontos'), '128.450 pts')
  assert.equal(valorDaPeca(1234.567, 'numero'), '1.234,57')
  assert.equal(valorDaPeca(Number.NaN, 'brl'), '')
  assert.equal(diaMesDaFonte('2026-10-02T13:00:00Z'), '02/10')
  assert.equal(diaMesDaFonte('ontem'), '')
  assert.equal(diaMesDaFonte(undefined), '')
})

test('as contas dos desenhos ficam dentro da caixa', () => {
  const s = caminhoDaSerie([142, 145, 144, 184], 1000, 300)
  assert.equal(s.pontos.length, 4)
  assert.equal(s.pontos[0]!.x, 0)
  assert.equal(s.pontos[3]!.x, 1000)
  assert.ok(s.pontos.every((p) => p.y >= 0 && p.y <= 300))
  assert.ok(s.pontos[3]!.y < s.pontos[0]!.y, 'o maior fica mais alto')
  assert.match(s.d, /^M0,[\d.]+L/)
  assert.equal(caminhoDaSerie([1], 10, 10).d, '')
  // série plana não divide por zero
  assert.ok(caminhoDaSerie([5, 5, 5], 100, 100).pontos.every((p) => Number.isFinite(p.y)))
  assert.equal(forcaDoCalor(1.9, 1.9), 1)
  assert.ok(forcaDoCalor(0.2, 1.9) > 0.2 / 1.9, 'a raiz deixa o pequeno visível')
  assert.equal(forcaDoCalor(0, 0), 0)
  const f = posicoesDaFaixa(171000, 189000, 204000)
  assert.ok(f.pessimista > 0 && f.otimista < 1 && f.pessimista < f.central && f.central < f.otimista)
  assert.deepEqual(progressoDaMeta(77400, 100000), { fracao: 0.774, pct: 77, falta: 22600 })
  assert.equal(progressoDaMeta(120, 100).fracao, 1)
  assert.equal(barraDoRanking(0.74, 0.92) < 1, true)
  assert.equal(barraDoRanking(0, 0.92), 0.06)
})
