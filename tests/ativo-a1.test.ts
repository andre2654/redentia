/**
 * As contas do /asset no desenho novo (A1Ativo, 07/12/2026): a tabela "Os
 * últimos 12 meses" (um provento por data com, a soma igual à do DY), o
 * próximo pagamento, a distância até o teto, a frase de cada indicador e o
 * eixo do gráfico. Funções puras de app/utils/ativoA1.ts.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { distanciaDoTeto, eixoDoGrafico, eventosDe12Meses, fraseDoIndicador, proximoPagamento, reaisDoProvento, tipoDoPapel } from '../app/utils/ativoA1.ts'
import { proventos12m, type ProventoRow } from '../app/utils/proventos.ts'

const HOJE = '2026-12-07'
const linha = (date: string, payDate: string, rate: number, label = 'Dividendo', income = true, hasExDate = true): ProventoRow => ({ date, hasExDate, payDate, rate, label, income })

test('eventosDe12Meses: um provento por data com, sem amortização, a soma igual à do DY', () => {
  const rows = [
    linha('2025-11-01', '2025-12-01', 9), // fora da janela
    linha('2025-12-22', '2026-02-20', 0.4716, 'Dividendo'),
    linha('2025-12-22', '2026-02-20', 0.4716, 'JCP'),
    linha('2026-04-22', '2026-05-20', 0.6631),
    linha('2026-06-01', '2026-06-20', 0.2, 'Amortização', false), // capital: fora
    linha('2026-08-21', '2026-12-21', 0.6741),
    linha('2026-08-21', '', 0.1, 'JCP'), // a definir
    linha('2026-12-20', '2027-01-10', 1), // data com no futuro: fora
  ]
  const ev = eventosDe12Meses(rows, HOJE)
  assert.deepEqual(ev.map((e) => e.data), ['2025-12-22', '2026-04-22', '2026-08-21'])
  assert.equal(ev[0]!.tipo, 'Dividendo + JCP')
  assert.equal(Number(ev[0]!.valor.toFixed(4)), 0.9432)
  assert.equal(ev[0]!.aReceber, false)
  assert.equal(ev[2]!.aReceber, true)
  const soma = ev.reduce((a, e) => a + e.valor, 0)
  assert.equal(Number(soma.toFixed(6)), Number(proventos12m(rows, HOJE).income12.toFixed(6)))
})

test('eventosDe12Meses: sem ex_date cada linha fica sozinha (duas datas com podem pagar no mesmo dia)', () => {
  const rows = [linha('2026-09-15', '2026-09-15', 0.1, 'JCP', true, false), linha('2026-09-15', '2026-09-15', 0.2, 'JCP', true, false)]
  assert.equal(eventosDe12Meses(rows, HOJE).length, 2)
})

test('proximoPagamento: o primeiro dia com pagamento depois de hoje, somando as linhas do dia', () => {
  const rows = [linha('2026-08-21', '2026-12-21', 0.6741), linha('2026-08-21', '2026-12-21', 0.1, 'JCP'), linha('2026-11-01', '2027-01-15', 1), linha('2026-01-01', '2026-02-01', 2), linha('2026-10-01', '', 3)]
  assert.deepEqual(proximoPagamento(rows, HOJE), { valor: 0.7741, pagamento: '2026-12-21' })
  assert.equal(proximoPagamento([linha('2026-01-01', '2026-02-01', 2)], HOJE), null)
})

test('distanciaDoTeto: em % do teto, como na calculadora', () => {
  assert.deepEqual(distanciaDoTeto(41.78, 61), { pct: ((61 - 41.78) / 61) * 100, lado: 'abaixo', texto: '31,5% abaixo' })
  assert.equal(distanciaDoTeto(70, 61)!.texto, '14,8% acima')
  assert.equal(distanciaDoTeto(61, 61)!.lado, 'no')
  assert.equal(distanciaDoTeto(null, 61), null)
  assert.equal(distanciaDoTeto(40, 0), null)
})

test('fraseDoIndicador: diz o que o número mede, com o número, sem dizer se é bom', () => {
  const ctx = { unidade: 'ação' as const, preco: 'R$ 41,78', renda12: 3.66 }
  assert.equal(fraseDoIndicador('P/L', '3,83', ctx), 'O preço equivale a 3,8 anos do lucro recente.')
  assert.equal(fraseDoIndicador('Dividend Yield', '8,80%', ctx), 'R$ 3,66 de proventos sobre o preço de R$ 41,78.')
  assert.equal(fraseDoIndicador('P/VP', '1,07', ctx), 'O preço é 1,07 vez o patrimônio por ação.')
  assert.equal(fraseDoIndicador('Margem Líquida', '23,8%', ctx), 'De cada R$ 100 vendidos, R$ 23,80 viram lucro.')
  assert.equal(fraseDoIndicador('Margem Líquida', '-0,5%', ctx), 'De cada R$ 100 vendidos, ficaram R$ 0,50 de prejuízo.')
  assert.equal(fraseDoIndicador('Receita (12M)', 'R$ 487,7B', ctx), 'O que a empresa vendeu em 12 meses.')
  assert.equal(fraseDoIndicador('Inventado', '1', ctx), null)
  for (const r of ['P/L', 'Dividend Yield', 'ROE', 'P/VP', 'EV/EBITDA', 'Margem Líquida', 'Dív. Líq./EBITDA']) {
    const f = fraseDoIndicador(r, '5,00', ctx) ?? ''
    assert.doesNotMatch(f, /\b(barat|car[oa]\b|compr|vend[ae]r|bom|ruim|excelente|atrativ)/i, r)
  }
})

test('tipoDoPapel e reaisDoProvento', () => {
  assert.equal(tipoDoPapel('PETR4', 'stock'), 'Preferencial (PN)')
  assert.equal(tipoDoPapel('PETR3', 'stock'), 'Ordinária (ON), com voto')
  assert.equal(tipoDoPapel('TAEE11', 'stock'), 'Unit (ações juntas)')
  assert.equal(tipoDoPapel('MXRF11', 'fii'), 'Cota de fundo imobiliário')
  assert.equal(tipoDoPapel('BTC', 'crypto'), null)
  assert.equal(reaisDoProvento(0.701), 'R$ 0,7010')
})

test('eixoDoGrafico: as pontas com o ano, os meses no meio na posição da data', () => {
  const serie = [{ t: '2025-12-07', v: 1 }, { t: '2026-06-07', v: 2 }, { t: '2026-12-07', v: 3 }]
  const e = eixoDoGrafico(serie)
  assert.equal(e[0]!.rotulo, 'dez 2025')
  assert.equal(e[e.length - 1]!.rotulo, '7 dez 2026')
  assert.equal(e.length, 5)
  assert.ok(e.slice(1, -1).every((x) => x.x > 8 && x.x < 92 && /^[a-z]{3}$/.test(x.rotulo)))
  assert.deepEqual(eixoDoGrafico([{ t: '2026-01-01', v: 1 }]), [])
})
