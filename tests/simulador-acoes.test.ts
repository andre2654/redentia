/**
 * Simulador de ações (/calculadora/acoes), 08/12/2026.
 *
 *  1. O tipo do provento: o /dividends/{t} devolve a chave com um espaço no
 *     fim ("label "); sem lê-la, todo JCP aparecia como "Dividendo".
 *  2. O começo da conta: o histórico guardado começa em 23/04/2021. Quem pede
 *     mais anos recebe a conta desde o primeiro pregão, e a simulação devolve
 *     o começo usado e o pedido, para a frase avisar.
 *
 * A conta do provento (a série é de retorno total até meados de maio de 2026
 * e o simulador soma os proventos por cima) NÃO muda aqui: diagnóstico em
 * Claude outputs/seo-revisao-2026-12-08/7-simulador-diagnostico.md.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { avisoDeHistoricoCurto, cleanChart, cleanDividends, simulateStock } from '../app/components/calculadoras/acoes/stock-math.ts'

const precos = cleanChart({
  data: [
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-04-23' },
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-05-03' },
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-05-20' },
    { ticker: 'XPTO4', market_price: 10, price_at: '2021-06-01' },
  ],
})
const proventos = cleanDividends({
  data: [
    { ticker: 'XPTO4', payment_date: '2021-05-20', ex_date: '2021-05-10', payment_pending: false, rate: '0.500000', 'label ': 'JCP' },
  ],
})

test('o tipo do provento sai da chave "label " (com espaço), não vira "Dividendo"', () => {
  assert.equal(proventos[0]!.type, 'JCP')
  const sim = simulateStock('XPTO4', precos, proventos, 1000, 0, 1, true)!
  assert.deepEqual(sim.dividendsHistory.map((d) => d.label), ['JCP'])
  // 100 ações × R$ 0,50 = R$ 50, que compram 5 ações a R$ 10
  assert.equal(sim.totalDividends, 50)
  assert.equal(sim.finalValue, 1050)
})

test('a simulação devolve o começo usado e o pedido; com histórico curto, o usado vem depois', () => {
  const dezAnos = simulateStock('XPTO4', precos, [], 1000, 0, 10, false)!
  assert.equal(dezAnos.inicio, '2021-04-23')
  assert.equal(dezAnos.inicioPedido, '2011-06-01')
  const umAno = simulateStock('XPTO4', precos, [], 1000, 0, 1, false)!
  assert.equal(umAno.inicio, '2021-04-23')
  assert.equal(umAno.inicioPedido, '2020-06-01')
})

test('a frase do simulador avisa quando o histórico começa depois do período pedido', () => {
  const dezAnos = simulateStock('XPTO4', precos, [], 1000, 0, 10, false)!
  assert.equal(avisoDeHistoricoCurto([dezAnos]), ' O histórico de XPTO4 começa em 23/04/2021, e a conta começa nesse dia.')
  // começo pedido num fim de semana: o primeiro pregão vem dias depois, sem aviso
  assert.equal(avisoDeHistoricoCurto([{ ticker: 'XPTO4', inicio: '2021-12-08', inicioPedido: '2021-12-05' }]), '')
  assert.equal(
    avisoDeHistoricoCurto([
      { ticker: 'AAAA3', inicio: '2021-04-23', inicioPedido: '2016-12-08' },
      { ticker: 'BBBB4', inicio: '2021-04-23', inicioPedido: '2016-12-08' },
      { ticker: 'CCCC11', inicio: '2022-01-10', inicioPedido: '2016-12-08' },
    ]),
    ' O histórico começa depois do período pedido: AAAA3 e BBBB4 em 23/04/2021; CCCC11 em 10/01/2022. A conta de cada um começa nesse dia.',
  )
  const vue = readFileSync(new URL('../app/components/calculadoras/acoes/CalcAcoesSimulator.vue', import.meta.url), 'utf8')
  assert.match(vue, /avisoDeHistoricoCurto\(c\.validos\)/)
})

test('a página não promete 10 anos que o histórico não tem', () => {
  const pagina = readFileSync(new URL('../app/pages/calculadora/acoes.vue', import.meta.url), 'utf8')
  const cenarios = pagina.slice(pagina.indexOf('popularScenarios'), pagina.indexOf('const exampleCards'))
  assert.doesNotMatch(cenarios, /years=10|10 anos/)
  assert.doesNotMatch(pagina, /ITUB4 nos últimos 10 anos/)
  const metodologia = readFileSync(new URL('../app/pages/metodologia.vue', import.meta.url), 'utf8')
  assert.doesNotMatch(metodologia, /desde 2010/)
})
