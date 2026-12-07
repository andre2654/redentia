/**
 * As datas do teste grátis (utils/cobranca.ts), no fuso de São Paulo: o aviso
 * por e-mail na véspera e a primeira cobrança no fim dos dias grátis.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { datasDoTeste } from '../app/utils/cobranca.ts'
import { DIAS_GRATIS } from '../app/utils/assinatura.ts'

test('assinando na segunda 07/12/2026: aviso na quarta 09/12, cobrança na quinta 10/12', () => {
  // 10h em São Paulo (UTC-3)
  const d = datasDoTeste(new Date('2026-12-07T13:00:00Z'))
  assert.equal(d.avisoTxt, 'Quarta, 09/12')
  assert.equal(d.cobrancaTxt, 'Quinta, 10/12')
  assert.equal(d.cobranca.getTime() - d.aviso.getTime(), 86_400_000)
})

test('o padrão é o DIAS_GRATIS da assinatura', () => {
  const agora = new Date('2026-12-07T13:00:00Z')
  assert.deepEqual(datasDoTeste(agora), datasDoTeste(agora, DIAS_GRATIS))
})

test('a data é a de São Paulo, não a do UTC', () => {
  // 23h30 de segunda em São Paulo já é terça no UTC
  const d = datasDoTeste(new Date('2026-12-08T02:30:00Z'))
  assert.equal(d.avisoTxt, 'Quarta, 09/12')
  assert.equal(d.cobrancaTxt, 'Quinta, 10/12')
})

test('virada de mês e de ano', () => {
  // sábado 28/11/2026 → aviso segunda 30/11, cobrança terça 01/12
  const nov = datasDoTeste(new Date('2026-11-28T15:00:00Z'))
  assert.equal(nov.avisoTxt, 'Segunda, 30/11')
  assert.equal(nov.cobrancaTxt, 'Terça, 01/12')
  // terça 29/12/2026 → aviso quinta 31/12, cobrança sexta 01/01
  const ano = datasDoTeste(new Date('2026-12-29T15:00:00Z'))
  assert.equal(ano.avisoTxt, 'Quinta, 31/12')
  assert.equal(ano.cobrancaTxt, 'Sexta, 01/01')
})
