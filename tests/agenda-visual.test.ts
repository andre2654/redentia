/**
 * A agenda no desenho novo (D1Dividendos, 07/12/2026): o topo da semana, as
 * barras e quais linhas ficam à mostra com o "Ver todos" fechado.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diaMesAgenda, seloDaAgenda, tituloCurtoDoDia, topoDaAgenda, verOsN, vistaDaAgenda } from '../app/utils/agendaVisual.ts'
import { destaquesDoMes, exemploDoMes, tipoMinusculo, type DiaAgenda, type EventoAgenda } from '../app/utils/agendaDividendos.ts'

function ev(ticker: string, pagamento: string, classe: EventoAgenda['classe'] = 'acao', extra: Partial<EventoAgenda> = {}): EventoAgenda {
  return {
    ticker, nome: ticker, tipo: 'Dividendo', valor: 'R$ 1,00', rate: 1, classe, pagamento, pagamentoTexto: pagamento,
    dataCom: '2026-11-30', dataComTexto: '30 nov 2026', dataEx: '2026-12-01', dataExTexto: '1 dez 2026', href: `/dividendos/${ticker}`, ...extra,
  }
}
function dia(data: string, n: number, classe: EventoAgenda['classe'] = 'acao'): DiaAgenda {
  return { data, titulo: data, eventos: Array.from({ length: n }, (_, i) => ev(`AAA${i}${data.slice(8)}`, data, classe)) }
}
const DEZ = { nome: 'dezembro', ano: 2026, inicio: '2026-12-01', fim: '2026-12-31' }
const dias = [dia('2026-12-01', 4), dia('2026-12-07', 49), dia('2026-12-08', 13), dia('2026-12-10', 37), dia('2026-12-11', 16), dia('2026-12-14', 104), dia('2026-12-21', 3), dia('2026-12-30', 2)]

test('domingo: o topo é a semana seguinte, de segunda a sexta, com o amanhã na segunda', () => {
  const t = topoDaAgenda(dias, '2026-12-06', DEZ)
  assert.equal(t.modo, 'semana')
  assert.equal(t.numero, 49 + 13 + 37 + 16)
  assert.deepEqual(t.frase, ['pagamentos nesta semana,', 'de 07 a 11 de dezembro.'])
  assert.deepEqual(t.barras.map((b) => b.rotulo), ['seg 07', 'ter 08', 'qua 09', 'qui 10', 'sex 11'])
  assert.deepEqual(t.barras.map((b) => b.n), [49, 13, 0, 37, 16])
  assert.equal(t.barras[0]!.selo, 'amanhã')
  assert.equal(t.barras[0]!.destaque, true)
  assert.equal(t.barras[0]!.altura, 92)
})

test('mês sem pagamento na semana de hoje: o topo é o mês, uma barra por semana', () => {
  const t = topoDaAgenda(dias, '2026-11-20', DEZ)
  assert.equal(t.modo, 'mes')
  assert.equal(t.numero, dias.reduce((n, d) => n + d.eventos.length, 0))
  assert.deepEqual(t.frase, ['pagamentos com data', 'em dezembro de 2026.'])
  assert.ok(t.barras.every((b) => b.n > 0))
  assert.equal(t.barras.find((b) => b.destaque)?.n, 115)
  assert.equal(t.barras[0]!.rotulo, '01 a 06')
})

test('a lista fechada mostra seis dias de hoje em diante, 3 linhas no primeiro e 2 nos outros, e nenhuma linha sai do HTML', () => {
  const v = vistaDaAgenda(dias, '2026-12-07', 'todos', false)
  assert.equal(v.length, dias.length)
  assert.deepEqual(v.filter((d) => d.aberto).map((d) => d.data), ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-21'])
  assert.equal(v[1]!.linhas.filter((l) => l.aMostra).length, 3)
  assert.equal(v[2]!.linhas.filter((l) => l.aMostra).length, 2)
  assert.equal(v[1]!.linhas.length, 49)
  const tudo = vistaDaAgenda(dias, '2026-12-07', 'todos', true)
  assert.ok(tudo.every((d) => d.linhas.every((l) => l.aMostra)))
  const aberto = vistaDaAgenda(dias, '2026-12-07', 'todos', false, new Set(['2026-12-14']))
  assert.equal(aberto.find((d) => d.data === '2026-12-14')!.linhas.filter((l) => l.aMostra).length, 104)
})

test('o filtro esconde por classe e o mês passado mostra o começo', () => {
  const mix = [{ data: '2026-12-07', titulo: '', eventos: [ev('PETR4', '2026-12-07'), ev('KNRI11', '2026-12-07', 'fii')] }]
  const v = vistaDaAgenda(mix, '2026-12-07', 'fii', false)
  assert.deepEqual(v[0]!.linhas.map((l) => l.noFiltro), [false, true])
  assert.equal(v[0]!.n, 1)
  const passado = vistaDaAgenda(dias, '2027-02-01', 'todos', false)
  assert.equal(passado.filter((d) => d.aberto).length, 6)
})

test('os rótulos curtos', () => {
  assert.equal(tituloCurtoDoDia('2026-12-07'), 'Segunda, 07/12')
  assert.equal(diaMesAgenda('2026-11-30'), '30/11')
  assert.equal(seloDaAgenda('2026-12-07', '2026-12-06'), 'amanhã')
  assert.equal(seloDaAgenda('2026-12-07', '2026-12-07'), 'hoje')
  assert.equal(verOsN(49), 'Ver os 49')
  assert.equal(tipoMinusculo('Dividendo + JCP'), 'dividendo + JCP')
  assert.equal(tipoMinusculo('JCP'), 'JCP')
})

test('quando paga: um por empresa, só papel com página, e o exemplo prefere a Petrobras', () => {
  const d: DiaAgenda[] = [
    { data: '2026-12-14', titulo: '', eventos: [ev('KNRI11', '2026-12-14', 'fii'), ev('XPTO34', '2026-12-14', 'bdr', { href: null })] },
    { data: '2026-12-21', titulo: '', eventos: [ev('PETR4', '2026-12-21', 'acao', { nome: 'Petrobras' }), ev('PETR3', '2026-12-21', 'acao', { nome: 'Petrobras' })] },
  ]
  const dest = destaquesDoMes(d, '2026-12-07')
  assert.ok(dest.every((e) => e.href))
  assert.equal(dest.filter((e) => e.nome === 'Petrobras').length, 1)
  assert.equal(exemploDoMes(d, dest)?.ticker, 'PETR4')
})
